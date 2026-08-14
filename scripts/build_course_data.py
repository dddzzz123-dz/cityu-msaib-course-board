from __future__ import annotations

import json
from collections import defaultdict
from datetime import date
from pathlib import Path

import openpyxl


ROOT = Path(__file__).resolve().parents[2]
SCHEDULE_BOOK = ROOT / "outputs" / "msaib_complete_sem_a_2026_27" / "CityU_MSAIB_Complete_Semester_A_2026_27.xlsx"
RESEARCH_BOOK = ROOT / "outputs" / "msaib_course_research_2026_27" / "CityU_MSAIB_课程深度信息_2026_27_含小红书原帖.xlsx"
OUTPUT = ROOT / "msaib-course-board" / "src" / "data" / "courses.json"


def rows_as_dicts(sheet, header_row: int):
    rows = list(sheet.values)
    header = list(rows[header_row])
    for values in rows[header_row + 1 :]:
        if not any(value is not None for value in values):
            continue
        yield {str(header[i]): values[i] for i in range(min(len(header), len(values)))}


schedule_wb = openpyxl.load_workbook(SCHEDULE_BOOK, data_only=True)
research_wb = openpyxl.load_workbook(RESEARCH_BOOK, data_only=True)

overview = list(rows_as_dicts(schedule_wb["课程总览"], 5))
section_rows = list(rows_as_dicts(schedule_wb["Section明细"], 5))
research_rows = list(rows_as_dicts(research_wb["课程研究总览"], 3))
source_rows = list(rows_as_dicts(research_wb["小红书原帖记录"], 3))

research_by_code = {str(row["Course Code"]): row for row in research_rows}
sources_by_code: dict[str, list[dict]] = defaultdict(list)
for source in source_rows:
    codes = str(source.get("涉及课程") or "").replace("；", ";").split(";")
    for code in (item.strip() for item in codes):
        if code:
            sources_by_code[code].append(
                {
                    "title": source.get("帖子标题"),
                    "author": source.get("作者"),
                    "date": str(source.get("发布日期") or "")[:10],
                    "url": source.get("原帖链接"),
                    "summary": source.get("记录到的信息"),
                    "caveat": source.get("限制/提醒"),
                }
            )

sections_by_code: dict[str, list[dict]] = defaultdict(list)
for row in section_rows:
    code = str(row["Course Code"])
    sections_by_code[code].append(
        {
            "crn": str(row.get("CRN") or ""),
            "section": str(row.get("Section") or ""),
            "credit": float(row.get("Credit") or 0),
            "campus": row.get("Campus"),
            "web": row.get("WEB"),
            "level": row.get("Level"),
            "available": row.get("Available"),
            "capacity": row.get("Capacity"),
            "waitlistAvailable": row.get("Waitlist Available"),
            "meetingDate": row.get("Meeting Date"),
            "day": row.get("Day"),
            "time": row.get("Time"),
            "building": row.get("Building"),
            "room": row.get("Room"),
            "instructor": row.get("Instructor"),
            "medium": row.get("Medium of Instruction"),
            "prerequisites": row.get("Prerequisites / Precursors"),
            "exclusiveCourse": row.get("Exclusive Course"),
            "restrictions": row.get("Restrictions / Notes"),
            "sourceUrl": row.get("Source URL"),
        }
    )

category_map = {
    "AI Core": "AI Core",
    "Business Core": "Business Core",
    "Elective": "Elective",
}

courses = []
for row in overview:
    code = str(row["Course Code"])
    research = research_by_code.get(code, {})
    courses.append(
        {
            "code": code,
            "title": row.get("Course Title"),
            "category": category_map.get(str(row.get("Category")), str(row.get("Category"))),
            "credit": float(row.get("Credit") or 0),
            "medium": row.get("Medium of Instruction"),
            "restrictions": row.get("Restrictions / Notes"),
            "aimsUrl": row.get("Source URL"),
            "sections": sections_by_code[code],
            "content": research.get("主要内容"),
            "tools": research.get("工具/技术"),
            "assessment": research.get("官方/当前考核结构"),
            "exam": research.get("考试"),
            "cheatsheet": research.get("开卷/Cheatsheet状态"),
            "workload": research.get("工作量信号"),
            "publicReview": research.get("公开风评摘要"),
            "confidence": research.get("证据置信度"),
            "officialSource": research.get("官方来源"),
            "publicSource": research.get("公开反馈来源"),
            "importantNote": research.get("重要备注"),
            "studentSources": sources_by_code.get(code, []),
        }
    )

payload = {
    "meta": {
        "programme": "MSc Artificial Intelligence in Business",
        "term": "Semester A 2026/27",
        "updated": date.today().isoformat(),
        "courseCount": len(courses),
        "sectionCount": sum(len(course["sections"]) for course in courses),
        "requirements": {
            "totalCredits": 30,
            "aiCore": "9 credits：IS5113、IS5542、IS6423 三门均须完成",
            "businessCore": "9 credits：EF5560、AC6761、MKT6614、MGT6310、MS5215、MS6219 中选三门",
            "electives": "12 credits：培养方案选修池中选四门",
            "termNote": "本页仅收录 Semester A 2026/27 在 Master Class Schedule 中找到且限制包含 MSAIB 的课程。",
        },
        "inspiration": [
            {
                "title": "CityU AIB 课表，顶级智斗",
                "url": "https://www.xiaohongshu.com/explore/6a687b78000000000f029046",
            },
            {
                "title": "CityU EC 2026 课程表+选课指南",
                "url": "https://www.xiaohongshu.com/explore/6a68eb06000000001c00c1a6",
            },
            {
                "title": "CityUEC Courses 26/27 开源项目",
                "url": "https://github.com/wodexiaobai322/CityUEC-courses-2627",
            },
        ],
    },
    "courses": courses,
}

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Wrote {len(courses)} courses / {payload['meta']['sectionCount']} sections to {OUTPUT}")
