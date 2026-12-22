from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

Priority = Literal["low", "medium", "high"]
TaskStatus = Literal["pending", "in_progress", "completed"]

class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    description: str = ""
    category: str = "Personal"
    priority: Priority = "medium"
    status: TaskStatus = "pending"
    due_at: datetime
    reminder_minutes: int = Field(default=10, ge=0, le=10080)

class TaskUpdate(TaskCreate):
    pass

class TaskOut(TaskCreate):
    id: int
    reminder_sent: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class NotificationOut(BaseModel):
    id: int
    task_id: int
    message: str
    created_at: datetime
    is_read: bool
    model_config = ConfigDict(from_attributes=True)

class DashboardOut(BaseModel):
    total: int
    pending: int
    in_progress: int
    completed: int
    due_soon: int
