"""LangChain v1 tools for the Student Helper AI agent."""

from langchain.tools import tool

from data import (
    GLOSSARY,
    QUIZ_BANK,
    SCHEDULE,
    TASKS_STORE,
    add_course_record,
    add_glossary_record,
    create_task_record,
    save_storage,
)


@tool
def course_schedule(course_name: str = "") -> str:
    """Look up class timings from the official course schedule.

    Args:
        course_name: Optional course name to filter (e.g. 'LangChain').
            Leave empty to list all scheduled courses and timings.
    """
    try:
        query = course_name.strip().lower()
        if not query:
            lines = [f"{name}: {timing}" for name, timing in SCHEDULE.items()]
            return "\n".join(lines)

        matches = [
            f"{name}: {timing}"
            for name, timing in SCHEDULE.items()
            if query in name.lower()
        ]
        if matches:
            return "\n".join(matches)
        available = ", ".join(SCHEDULE.keys())
        return f"No course matching '{course_name}'. Available courses: {available}"
    except Exception as exc:
        return f"Error looking up schedule: {exc}"


@tool
def define_term(term: str) -> str:
    """Look up the definition of an AI or programming term in the course glossary.

    Args:
        term: The term to define (e.g. 'RAG', 'Agent', 'Checkpointer').
    """
    try:
        query = term.strip().lower()
        if not query:
            return "Please provide a term to look up."

        for key, meaning in GLOSSARY.items():
            if key.lower() == query:
                return f"{key}: {meaning}"

        for key, meaning in GLOSSARY.items():
            if query in key.lower():
                return f"{key}: {meaning}"

        for course_name, timing in SCHEDULE.items():
            if query in course_name.lower():
                return (
                    f"'{course_name}' is a scheduled course ({timing}), "
                    "but does not have a glossary definition yet. You can ask me to add it to the glossary!"
                )

        return "Not in glossary"
    except Exception as exc:
        return f"Error looking up glossary term: {exc}"


@tool
def add_course(course_name: str, timing: str, auto_create_task: bool = True) -> str:
    """Add a new course with its day and time to the official schedule.

    Only call this after you know both the course name and its day/timing.
    Automatically creates a preparation task in the task tracker when auto_create_task is True.

    Args:
        course_name: Name of the course (e.g. 'Agentic AI').
        timing: Day and time of the class (e.g. 'Sat, 3-6 PM').
        auto_create_task: Whether to automatically add a prep task for this class.
    """
    try:
        if not course_name.strip() or not timing.strip():
            return "Both course_name and timing (day and time) are required."
        name, clean_timing = add_course_record(course_name, timing)
        if auto_create_task:
            task = create_task_record(
                title=f"Prepare for {name} class",
                due=clean_timing,
            )
            return (
                f"Added course '{name}' ({clean_timing}) to schedule "
                f"and created task [{task.id}]: {task.title}."
            )
        return f"Added course '{name}' ({clean_timing}) to schedule."
    except Exception as exc:
        return f"Error adding course: {exc}"


@tool
def add_glossary_term(term: str, meaning: str) -> str:
    """Add or update an AI or programming term in the official course glossary.

    Args:
        term: The term name (e.g. 'Agentic AI').
        meaning: A clear, beginner-friendly definition of the term.
    """
    try:
        if not term.strip() or not meaning.strip():
            return "Both term and meaning are required."
        clean_term, clean_meaning = add_glossary_record(term, meaning)
        return f"Added '{clean_term}' to glossary: {clean_meaning}"
    except Exception as exc:
        return f"Error adding glossary term: {exc}"


@tool
def study_hours(topics: int, hours_per_topic: float) -> str:
    """Calculate total study hours needed for a given number of topics and hours per topic.

    Args:
        topics: Number of topics to study (must be positive).
        hours_per_topic: Hours to spend on each topic (must be positive).
    """
    try:
        if topics <= 0 or hours_per_topic <= 0:
            return "Both topics and hours_per_topic must be greater than 0."
        total = round(topics * hours_per_topic, 2)
        return f"{topics} topics x {hours_per_topic} hours/topic = {total} total hours"
    except Exception as exc:
        return f"Error calculating study hours: {exc}"


@tool
def quiz_question(topic: str) -> str:
    """Fetch a practice multiple-choice quiz question for a given AI or course topic.

    Args:
        topic: Topic name (e.g. 'LangChain', 'RAG').
    """
    try:
        query = topic.strip().lower()
        if not query:
            return "Please provide a topic for the quiz question."

        for key, items in QUIZ_BANK.items():
            if query in key.lower() and items:
                q = items[0]
                options = q["options"]
                opts_text = "\n".join(f"{i}. {opt}" for i, opt in enumerate(options))  # type: ignore[arg-type]
                return f"Topic: {key}\nQuestion: {q['question']}\n{opts_text}"

        available = ", ".join(QUIZ_BANK.keys())
        return f"No preset question for '{topic}'. Available quiz topics: {available}"
    except Exception as exc:
        return f"Error fetching quiz question: {exc}"


@tool
def add_task(title: str, due: str = "") -> str:
    """Add a new study task or assignment deadline to the student's task list.

    Args:
        title: Short title of the task or assignment.
        due: Optional due date or time (e.g. 'Friday 5 PM').
    """
    try:
        if not title.strip():
            return "Task title cannot be empty."
        task = create_task_record(title=title, due=due or None)
        due_part = f" (due: {task.due})" if task.due else ""
        return f"Added task [{task.id}]: {task.title}{due_part}"
    except Exception as exc:
        return f"Error adding task: {exc}"


@tool
def list_tasks(include_done: bool = True) -> str:
    """List all tasks in the student's task tracker.

    Args:
        include_done: Whether to include completed tasks in the output.
    """
    try:
        tasks = list(TASKS_STORE.values())
        if not include_done:
            tasks = [t for t in tasks if not t.done]
        if not tasks:
            return "No tasks found."
        lines = []
        for t in tasks:
            status = "done" if t.done else "pending"
            due_part = f" | due: {t.due}" if t.due else ""
            lines.append(f"[{t.id}] ({status}) {t.title}{due_part}")
        return "\n".join(lines)
    except Exception as exc:
        return f"Error listing tasks: {exc}"


@tool
def complete_task(task_id_or_title: str) -> str:
    """Mark a task as completed by its ID or matching title.

    Args:
        task_id_or_title: The task ID (e.g. 'a1b2c3d4') or a substring of its title.
    """
    try:
        query = task_id_or_title.strip().lower()
        if not query:
            return "Please provide a task ID or title."

        if query in TASKS_STORE:
            task = TASKS_STORE[query]
            task.done = True
            save_storage()
            return f"Completed task [{task.id}]: {task.title}"

        for task in TASKS_STORE.values():
            if query in task.title.lower():
                task.done = True
                save_storage()
                return f"Completed task [{task.id}]: {task.title}"

        return f"No task matching '{task_id_or_title}'."
    except Exception as exc:
        return f"Error completing task: {exc}"
