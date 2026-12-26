#API contract pydantic models for Echo
from typing import Annotated, Literal, Optional
from pydantic import BaseModel, Field

#uci move is 5 chars max (e7e8q), cap loosely
UciStr = Annotated[str, Field(max_length=10)]

class MoveRequest(BaseModel):
    fen: str = Field(max_length=120)
    history: list[UciStr] = Field(default_factory=list, max_length=600)

class MoveResponse(BaseModel):
    uci: str
    san: str
    eval: Optional[int] = None
    depth: Optional[int] = None
    source: Literal["book", "maia", "random"] #which part of Echo gave the move
    time_ms: int

class HealthResponse(BaseModel):
    status: str
    version: str
