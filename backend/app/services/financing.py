"""Amortising loan calculator (annuity formula)."""

from __future__ import annotations

from app.schemas.engagement import FinancingIn, FinancingMonth, FinancingOut

DISCLAIMER = (
    "Diese Berechnung dient ausschließlich der Orientierung und ist kein "
    "verbindliches Finanzierungsangebot. Zinsen, Gebühren und Konditionen "
    "können je nach Anbieter und Bonität abweichen."
)


def calculate_financing(data: FinancingIn) -> FinancingOut:
    loan_amount = float(data.price - data.down_payment)
    months = data.months
    monthly_rate = data.annual_rate / 100 / 12

    if loan_amount <= 0:
        return FinancingOut(
            price=data.price,
            down_payment=data.down_payment,
            loan_amount=0,
            monthly_installment=0,
            total_repayment=0,
            total_interest=0,
            months=months,
            annual_rate=data.annual_rate,
            schedule=[],
            disclaimer=DISCLAIMER,
        )

    if monthly_rate == 0:
        installment = loan_amount / months
        schedule = []
        balance = loan_amount
        for month in range(1, months + 1):
            principal = installment
            balance = max(0.0, balance - principal)
            schedule.append(
                FinancingMonth(
                    month=month,
                    interest=0.0,
                    principal=round(principal, 2),
                    balance=round(balance, 2),
                )
            )
        total_repayment = loan_amount
    else:
        factor = (1 + monthly_rate) ** months
        installment = loan_amount * monthly_rate * factor / (factor - 1)
        schedule = []
        balance = loan_amount
        for month in range(1, months + 1):
            interest = balance * monthly_rate
            principal = installment - interest
            if month == months:
                principal = balance
                installment_actual = principal + interest
            else:
                installment_actual = installment
            balance = max(0.0, balance - principal)
            schedule.append(
                FinancingMonth(
                    month=month,
                    interest=round(interest, 2),
                    principal=round(principal, 2),
                    balance=round(balance, 2),
                )
            )
        total_repayment = installment * (months - 1) + (
            schedule[-1].principal + schedule[-1].interest
        )

    total_interest = total_repayment - loan_amount

    return FinancingOut(
        price=data.price,
        down_payment=data.down_payment,
        loan_amount=round(loan_amount, 2),
        monthly_installment=round(installment, 2),
        total_repayment=round(total_repayment, 2),
        total_interest=round(total_interest, 2),
        months=months,
        annual_rate=data.annual_rate,
        schedule=schedule,
        disclaimer=DISCLAIMER,
    )
