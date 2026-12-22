from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")
from email.message import EmailMessage
import smtplib
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models import Task, Notification
from app.config import settings

def send_email(subject: str, body: str):
    if not all([settings.smtp_host, settings.smtp_from, settings.smtp_to]):
        return
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.smtp_from
    message["To"] = settings.smtp_to
    message.set_content(body)
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        if settings.smtp_use_tls:
            server.starttls()
        if settings.smtp_username:
            server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(message)

def check_due_reminders():
    db: Session = SessionLocal()
    try:
        now = datetime.now(IST).replace(tzinfo=None)
        tasks = db.query(Task).filter(
            Task.status != "completed",
            Task.reminder_sent.is_(False),
            Task.due_at <= now + timedelta(days=7)
        ).all()
        for task in tasks:
            # A reminder is created when the configured reminder threshold has been reached.
            trigger_at = task.due_at - timedelta(minutes=task.reminder_minutes)
            if now >= trigger_at:
                note = Notification(
                    task_id=task.id,
                    message=f'Reminder: "{task.title}" is due soon.'
                )
                db.add(note)
                task.reminder_sent = True
                try:
                    send_email("TaskNest reminder", f'Task "{task.title}" is due at {task.due_at}.')
                except Exception as exc:
                    print(f"Email reminder failed: {exc}")
        db.commit()
    finally:
        db.close()
