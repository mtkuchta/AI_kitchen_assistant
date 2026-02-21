"""Shared data schemas for the backend."""

from __future__ import annotations

from dataclasses import dataclass

VALID_MEAL_TYPES = {"śniadanie", "obiad", "kolacja", "deser"}


@dataclass(frozen=True, slots=True)
class RecipeRequest:
    """Request body for POST /api/recipes."""

    ingredients: list[str]
    meal_type: str


@dataclass(frozen=True, slots=True)
class Recipe:
    """Single recipe suggestion."""

    name: str
    ingredients_used: list[str]
    missing_ingredients: list[str]
    steps: list[str]


@dataclass(frozen=True, slots=True)
class RecipeResponse:
    """Response schema for POST /api/recipes."""

    status: str  # "recipes_found" | "missing_ingredients" | "error"
    recipes: list[Recipe]
    shopping_list: list[str]
