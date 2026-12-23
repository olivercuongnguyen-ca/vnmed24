"""Pricing business rules for VNMED24."""
from app.core.exceptions import UnprocessableEntityError


def calculate_partner_price_cap(partner_cost_price: int) -> int:
    """Compute floor(partner_cost_price * 1.30) using exact integer arithmetic."""
    if partner_cost_price <= 0:
        raise UnprocessableEntityError(
            message="Giá vốn đối tác phải lớn hơn 0.",
            code="INVALID_PRICING",
        )
    return (partner_cost_price * 130) // 100


def validate_partner_price_cap(unit_price: int | None, partner_cost_price: int | None) -> int:
    """Validate that an uncatalogued/partner drug price does not exceed +30% of cost price."""
    if partner_cost_price is None or partner_cost_price <= 0:
        raise UnprocessableEntityError(
            message="Thuốc không có giá niêm yết bắt buộc phải nhập giá vốn đối tác (> 0).",
            code="INVALID_PRICING",
        )
    if unit_price is None or unit_price <= 0:
        raise UnprocessableEntityError(
            message="Đơn giá bán phải lớn hơn 0.",
            code="INVALID_PRICING",
        )

    max_allowed = calculate_partner_price_cap(partner_cost_price)
    if unit_price > max_allowed:
        raise UnprocessableEntityError(
            message=f"Đơn giá ({unit_price:,}đ) vượt quá trần +30% so với giá vốn đối tác ({max_allowed:,}đ).",
            code="PRICE_CAP_EXCEEDED",
            details={
                "partner_cost_price": partner_cost_price,
                "unit_price": unit_price,
                "max_allowed_price": max_allowed,
            },
        )
    return max_allowed
