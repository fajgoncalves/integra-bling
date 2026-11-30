"""Posição financeira numa data: saldo do Mercado Pago (extrato) + Caixa e Bancos do Bling (por conta) + estoque
(informado) − contas a pagar em aberto naquela data (Bling, considerando o que foi pago depois da data)."""
import json
import datetime as dt
from collections import defaultdict

from sqlalchemy import select, func

from db import Empresa, MLExtrato, Movimento, ContaFinanceira, ContaPagar, ContaOrigem
from seguranca import get_config


def cfg(emp: Empresa) -> dict:
    try:
        c = json.loads(emp.posicao_cfg or "")
        return c if isinstance(c, dict) else {}
    except ValueError:
        return {}


def _f(v):
    return float(v or 0)


def calcular(s, emp: Empresa, data: dt.date):
    c = cfg(emp)
    fora = {str(x) for x in c.get("fora", [])}  # contas que não entram na soma
    avisos = []
    fim_dia = dt.datetime.combine(data, dt.time.max)

    # Mercado Pago: saldo depois do último movimento do extrato até a data
    ult = s.scalar(select(MLExtrato).where(MLExtrato.empresa_id == emp.id, MLExtrato.data <= fim_dia,
                                           MLExtrato.saldo.isnot(None)).order_by(MLExtrato.data.desc(), MLExtrato.id.desc()).limit(1))
    lido_ate = s.scalar(select(func.max(MLExtrato.data)).where(MLExtrato.empresa_id == emp.id))
    mp = {"saldo": round(_f(ult.saldo), 2) if ult else None, "em": ult.data.isoformat() if ult else None,
          "extrato_lido_ate": lido_ate.isoformat() if lido_ate else None, "entra": "MP" not in fora}
    if not ult:
        avisos.append("Sem saldo do Mercado Pago até essa data (o extrato ainda não foi lido ou não traz o saldo).")
    elif lido_ate and lido_ate.date() < data:
        avisos.append(f"Extrato do Mercado Pago lido até {lido_ate.strftime('%d/%m/%Y %H:%M')}: o saldo é o dessa hora.")

    # Caixa e Bancos (Bling): soma de todos os lançamentos de cada conta até a data
    nomes = {x.id_externo: x for x in s.scalars(select(ContaFinanceira).where(ContaFinanceira.empresa_id == emp.id)).all()}
    saldos = defaultdict(float)
    for conta, dc, tot in s.execute(select(Movimento.conta_id, Movimento.deb_cred, func.sum(Movimento.valor))
                                    .where(Movimento.empresa_id == emp.id, Movimento.data <= data)
                                    .group_by(Movimento.conta_id, Movimento.deb_cred)).all():
        saldos[conta or 0] += _f(tot) * (1 if dc == "C" else -1)
    contas = []
    for k, v in saldos.items():
        cf = nomes.get(k)
        contas.append({"id": str(k), "nome": cf.descricao if cf else ("Sem conta informada" if not k else f"Conta {k}"),
                       "saldo": round(v, 2), "entra": str(k) not in fora})
    contas.sort(key=lambda x: x["nome"])
    bling_ate = s.scalar(select(func.max(Movimento.data)).where(Movimento.empresa_id == emp.id))
    if not contas:
        avisos.append("Sem lançamentos de Caixa e Bancos do Bling: atualize o Bling da empresa.")
    elif bling_ate and bling_ate < data:
        avisos.append(f"Caixa e Bancos do Bling lido até {bling_ate.strftime('%d/%m/%Y')}.")
    if any("mercado pago" in x["nome"].lower() and x["entra"] for x in contas) and mp["entra"]:
        avisos.append("Há uma conta do Mercado Pago no Bling e o saldo do Mercado Pago pelo extrato também está somando: "
                      "desmarque uma das duas para não contar duas vezes.")

    # contas a pagar em aberto na data: emitidas até a data e (ainda abertas ou pagas depois da data)
    cats = {x.codigo: x.descricao for x in s.scalars(select(ContaOrigem).where(ContaOrigem.empresa_id == emp.id,
                                                                                ContaOrigem.origem == "BLING")).all()}
    pagar = []
    for x in s.scalars(select(ContaPagar).where(ContaPagar.empresa_id == emp.id, ContaPagar.situacao.in_(("1", "2", "3")))).all():
        if x.emissao and x.emissao > data:
            continue
        if x.situacao == "2":
            if not x.data_pagamento or x.data_pagamento <= data:
                continue
            valor, st = _f(x.valor), f"paga em {x.data_pagamento.strftime('%d/%m/%Y')}"
        else:
            valor, st = (_f(x.saldo) or _f(x.valor)), ("em aberto" if x.situacao == "1" else "paga em parte (saldo)")
        pagar.append({"id": x.id_externo, "fornecedor": x.contato or (f"Contato {x.contato_id}" if x.contato_id else ""),
                      "documento": x.documento, "historico": x.historico, "categoria": cats.get(x.categoria_codigo, ""),
                      "emissao": x.emissao.isoformat() if x.emissao else None,
                      "vencimento": x.vencimento.isoformat() if x.vencimento else None, "valor": round(valor, 2),
                      "vencida": bool(x.vencimento and x.vencimento < data), "situacao": st})
    pagar.sort(key=lambda p: (p["vencimento"] or "9999", p["fornecedor"]))
    lido = get_config(s, f"pagar_lido_ate_{emp.id}")
    if not lido:
        avisos.append("As contas a pagar do Bling ainda não foram lidas: clique em Atualizar contas a pagar.")
    elif data < dt.date(2026, 9, 1):
        avisos.append("As contas pagas são lidas a partir de 01/09/2026: antes disso a posição das contas a pagar não é confiável.")
    sem_emissao = sum(1 for p in pagar if not p["emissao"])
    if sem_emissao:
        avisos.append(f"{sem_emissao} conta(s) sem data de emissão lida: entram como em aberto.")

    estoque = c.get("estoque", {}).get(data.isoformat())
    t_caixa = round(sum(x["saldo"] for x in contas if x["entra"]), 2)
    t_mp = round(mp["saldo"] or 0, 2) if mp["entra"] else 0.0
    t_pagar = round(sum(p["valor"] for p in pagar), 2)
    t_est = round(_f(estoque), 2)
    return {"data": data.isoformat(), "mercado_pago": mp, "contas": contas, "pagar": pagar, "estoque": estoque,
            "pagar_lido_ate": lido or None,
            "totais": {"caixa_bancos": t_caixa, "mercado_pago": t_mp, "estoque": t_est, "disponivel": round(t_caixa + t_mp + t_est, 2),
                       "contas_pagar": t_pagar, "vencidas": round(sum(p["valor"] for p in pagar if p["vencida"]), 2),
                       "posicao": round(t_caixa + t_mp + t_est - t_pagar, 2)},
            "avisos": avisos}
