"use client";

import { useEffect, useMemo, useState } from "react";
import data from "../data/courses.json";

const DAY_NAMES = { M: "周一", T: "周二", W: "周三", R: "周四", F: "周五", S: "周六" };
const DAYS = ["M", "T", "W", "R", "F", "S"];
const CATEGORY_LABEL = { "AI Core": "AI Core", "Business Core": "Business Core", Elective: "Elective" };
const CATEGORY_CLASS = { "AI Core": "ai", "Business Core": "business", Elective: "elective" };
const DEFAULT_AI_CORE = ["14029", "15313"];
const EXTRA_SOURCES = [
  {
    type: "小红书",
    title: "CityU MSAIB Semester A 课程整理",
    note: "我们根据 Master Class Schedule 整理的课程清单",
    url: "https://www.xiaohongshu.com/discovery/item/6a686170000000000101e05f",
  },
  {
    type: "小红书",
    title: "CityU AIB 课表，顶级智斗",
    note: "AIB 学生的一周排课与实习时间讨论",
    url: "https://www.xiaohongshu.com/explore/6a687b78000000000f029046",
  },
];

function minutes(value) {
  if (!value) return null;
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function splitTime(value) {
  if (!value) return [null, null];
  return value.split(" - ").map(minutes);
}

function roundedRect(ctx, x, y, width, height, radius = 16) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function shortenText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

function exportTimetableImage(selectedSections, selectedCredits) {
  const canvas = document.createElement("canvas");
  const width = 1800;
  const height = 1280;
  const left = 150;
  const right = 60;
  const gridTop = 300;
  const dayHeaderHeight = 74;
  const gridBottom = 1120;
  const startHour = 9;
  const endHour = 22;
  const dayWidth = (width - left - right) / DAYS.length;
  const hourHeight = (gridBottom - gridTop - dayHeaderHeight) / (endHour - startHour);
  const ctx = canvas.getContext("2d");
  const colors = { ai: "#baf43c", business: "#b9ddff", elective: "#ffb69c" };
  const ink = "#111111";

  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = "#f7f7f4";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, width, 180);
  ctx.fillStyle = "#baf43c";
  ctx.fillRect(width - 430, 0, 430, 180);
  ctx.fillStyle = "#ffffff";
  ctx.font = '800 66px "Microsoft YaHei", sans-serif';
  ctx.fillText("MSAIB 课程表", 60, 86);
  ctx.font = '600 23px "Cascadia Mono", monospace';
  ctx.fillStyle = "#b9ddff";
  ctx.fillText("2026/27 SEMESTER A", 62, 132);
  ctx.fillStyle = ink;
  ctx.font = '800 48px "Cascadia Mono", monospace';
  ctx.fillText(String(new Set(selectedSections.filter((item) => item.credit > 0).map((item) => item.code)).size), width - 380, 78);
  ctx.font = '600 20px "Microsoft YaHei", sans-serif';
  ctx.fillText(`门课程  ·  ${selectedCredits} 学分`, width - 380, 120);

  ctx.fillStyle = ink;
  ctx.font = '700 22px "Microsoft YaHei", sans-serif';
  ctx.fillText("点击网页中的 Section 即可调整，下图按当前选择生成", 60, 235);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(left, gridTop, width - left - right, gridBottom - gridTop);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(left, gridTop, width - left - right, gridBottom - gridTop);

  DAYS.forEach((day, index) => {
    const x = left + index * dayWidth;
    ctx.fillStyle = index % 2 === 0 ? "#e6edff" : "#ffffff";
    ctx.fillRect(x, gridTop, dayWidth, dayHeaderHeight);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, gridTop, dayWidth, dayHeaderHeight);
    ctx.fillStyle = ink;
    ctx.font = '800 24px "Microsoft YaHei", sans-serif';
    ctx.fillText(DAY_NAMES[day], x + 18, gridTop + 32);
    ctx.fillStyle = "#2457ff";
    ctx.font = '700 16px "Cascadia Mono", monospace';
    ctx.fillText(day, x + 18, gridTop + 57);
  });

  for (let hour = startHour; hour <= endHour; hour += 1) {
    const y = gridTop + dayHeaderHeight + (hour - startHour) * hourHeight;
    ctx.strokeStyle = hour === endHour ? ink : "#c9c9c2";
    ctx.lineWidth = hour === endHour ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(width - right, y);
    ctx.stroke();
    ctx.fillStyle = "#555555";
    ctx.font = '600 17px "Cascadia Mono", monospace';
    ctx.textAlign = "right";
    ctx.fillText(`${String(hour).padStart(2, "0")}:00`, left - 18, y + 6);
  }
  ctx.textAlign = "left";

  DAYS.forEach((day, index) => {
    const x = left + index * dayWidth;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, gridTop);
    ctx.lineTo(x, gridBottom);
    ctx.stroke();
  });

  selectedSections.filter((item) => item.day && item.time).forEach((event) => {
    const dayIndex = DAYS.indexOf(event.day);
    const [start, end] = splitTime(event.time);
    const x = left + dayIndex * dayWidth + 8;
    const y = gridTop + dayHeaderHeight + ((start - startHour * 60) / 60) * hourHeight + 4;
    const eventHeight = Math.max(64, ((end - start) / 60) * hourHeight - 8);
    const eventWidth = dayWidth - 16;
    ctx.fillStyle = colors[CATEGORY_CLASS[event.category]];
    roundedRect(ctx, x, y, eventWidth, eventHeight, 12);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 12, y + 8, eventWidth - 24, eventHeight - 16);
    ctx.clip();
    ctx.fillStyle = ink;
    ctx.font = '800 24px "Cascadia Mono", monospace';
    ctx.fillText(event.code, x + 16, y + 31);
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(shortenText(ctx, `${event.section}  ${event.time}`, eventWidth - 30), x + 16, y + 57);
    if (eventHeight > 82) {
      ctx.font = '600 14px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = "#3d3d3d";
      ctx.fillText(shortenText(ctx, `${event.building || ""} ${event.room || ""}`.trim(), eventWidth - 30), x + 16, y + 80);
    }
    ctx.restore();
  });

  const untimed = selectedSections.filter((item) => !item.day || !item.time);
  ctx.fillStyle = ink;
  ctx.font = '700 18px "Microsoft YaHei", sans-serif';
  const untimedText = untimed.length ? `无固定时间：${untimed.map((item) => `${item.code} ${item.section}`).join("、")}` : "无固定时间课程：无";
  ctx.fillText(shortenText(ctx, untimedText, width - 120), 60, 1180);
  ctx.fillStyle = "#555555";
  ctx.font = '500 16px "Microsoft YaHei", sans-serif';
  ctx.fillText("课程时间来自 CityU Master Class Schedule · 生成日期 2026-07-29", 60, 1225);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(false);
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = "CityU-MSAIB-Semester-A-课表.png";
      link.click();
      URL.revokeObjectURL(url);
      resolve(true);
    }, "image/png");
  });
}

function conflicts(selectedSections, nextSection) {
  if (!nextSection.day || !nextSection.time) return [];
  const [nextStart, nextEnd] = splitTime(nextSection.time);
  return selectedSections.filter((section) => {
    if (section.day !== nextSection.day || !section.time) return false;
    const [start, end] = splitTime(section.time);
    return nextStart < end && nextEnd > start;
  });
}

function Icon({ name }) {
  const paths = {
    plus: "M12 5v14M5 12h14",
    check: "m5 12 4 4L19 6",
    search: "m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
    close: "M6 6l12 12M18 6 6 18",
    arrow: "M7 17 17 7M7 7h10v10",
    info: "M12 16v-4M12 8h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    link: "M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function SectionLine({ course, section, chosen, selectedSections, onToggle }) {
  const clashes = conflicts(selectedSections.filter((item) => item.crn !== section.crn), section);
  return (
    <div className={`section-line ${chosen ? "chosen" : ""}`}>
      <button className="section-toggle" onClick={() => onToggle(course, section)}>
        <span className="section-code">{section.section}</span>
        <span className="section-when">{section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定上课时间"}</span>
        <span className="section-teacher">{section.instructor || "Instructor TBA"}</span>
        {section.credit === 0 && <span className="micro-tag">0 学分配套课</span>}
        {clashes.length > 0 && !chosen && <span className="clash-tag">时间冲突</span>}
        <span className="round-action">{chosen ? <Icon name="check" /> : <Icon name="plus" />}</span>
      </button>
    </div>
  );
}

function CourseCard({ course, selectedSections, onToggle, onOpen }) {
  const selected = course.sections.filter((section) => selectedSections.some((item) => item.crn === section.crn));
  const xhsCount = course.studentSources?.length || 0;
  return (
    <article className={`course-card ${CATEGORY_CLASS[course.category]}`}>
      <div className="course-topline">
        <span className="course-code">{course.code}</span>
        <span className="course-category">{CATEGORY_LABEL[course.category]}</span>
        {course.category === "AI Core" && <span className="core-mark">本学期核心课</span>}
      </div>
      <button className="course-heading" onClick={() => onOpen(course)}>
        <h3>{course.title}</h3>
        <span className="open-detail">完整资料 <Icon name="arrow" /></span>
      </button>
      <div className="course-facts">
        <div><b>学分</b><span>{course.credit}</span></div>
        <div><b>考试</b><span>{course.exam || "待确认"}</span></div>
        <div><b>工具 / 主题</b><span>{course.tools || "见课程详情"}</span></div>
      </div>
      <section className="card-review">
        <div><b>小红书风评总结</b><span>{course.confidence || "公开资料有限"}</span></div>
        <p>{course.publicReview || "暂未找到足够可靠的公开课程体验，欢迎在下方补充评价。"}</p>
        {xhsCount > 0 && (
          <div className="card-originals">
            <span>相关原帖</span>
            {course.studentSources.map((source, index) => (
              <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>原帖 {index + 1}<Icon name="arrow" /></a>
            ))}
          </div>
        )}
      </section>
      <div className="card-sources">
        {course.officialSource && <a href={course.officialSource} target="_blank" rel="noreferrer">官方课程页 <Icon name="arrow" /></a>}
        <button onClick={() => onOpen(course)}>查看完整资料</button>
      </div>
      <div className="section-list">
        {course.sections.map((section) => (
          <SectionLine
            key={section.crn}
            course={course}
            section={section}
            chosen={selected.some((item) => item.crn === section.crn)}
            selectedSections={selectedSections}
            onToggle={onToggle}
          />
        ))}
      </div>
    </article>
  );
}

function QuickCoursePicker({ courses, selectedSections, onToggleCourse, onToggleSection }) {
  const [expanded, setExpanded] = useState([]);
  const groups = ["AI Core", "Business Core", "Elective"];

  function toggleExpanded(code) {
    setExpanded((current) => current.includes(code)
      ? current.filter((item) => item !== code)
      : [...current, code]);
  }

  return (
    <aside className="quick-picker" aria-label="快速选课">
      <div className="quick-picker-head">
        <div><span>QUICK ADD</span><h3>快速选课</h3></div>
        <p>先加入课程，需要换时间时再展开 Section。</p>
      </div>
      <div className="quick-picker-scroll">
        {groups.map((group) => (
          <section className="quick-group" key={group}>
            <h4>{CATEGORY_LABEL[group]}</h4>
            {courses.filter((course) => course.category === group).map((course) => {
              const selected = selectedSections.filter((item) => item.code === course.code);
              const selectedMain = selected.find((item) => item.credit > 0) || selected[0];
              const isExpanded = expanded.includes(course.code);
              return (
                <div className={`quick-course ${selected.length ? "selected" : ""}`} key={course.code}>
                  <div className="quick-course-line">
                    <button className="quick-course-info" onClick={() => toggleExpanded(course.code)} aria-expanded={isExpanded}>
                      <b>{course.code}</b>
                      <span>{course.title}</span>
                      <small>{selectedMain ? `${selectedMain.section} · ${selectedMain.day ? DAY_NAMES[selectedMain.day] : "无固定时间"}` : `${course.credit} 学分`}</small>
                    </button>
                    <button className="quick-add" onClick={() => onToggleCourse(course)}>
                      {selected.length ? "移除" : "加入"}
                    </button>
                    <button className="quick-expand" onClick={() => toggleExpanded(course.code)} aria-label={`${isExpanded ? "收起" : "展开"} ${course.code} 的时间`}>
                      {isExpanded ? "−" : "+"}
                    </button>
                  </div>
                  {isExpanded && (
                    <div className="quick-sections">
                      {course.sections.map((section) => {
                        const chosen = selectedSections.some((item) => item.crn === section.crn);
                        return (
                          <button className={chosen ? "chosen" : ""} onClick={() => onToggleSection(course, section)} key={section.crn}>
                            <b>{section.section}</b>
                            <span>{section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定时间"}</span>
                            <small>{section.building || ""} {section.room || ""}</small>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </aside>
  );
}

function Timetable({ selectedSections, onRemove }) {
  const startHour = 9;
  const endHour = 22;
  const hourHeight = 42;
  const events = selectedSections.filter((item) => item.day && item.time);
  return (
    <div className="timetable-shell">
      <div className="timetable">
        <div className="day-head empty" />
        {DAYS.map((day) => <div className="day-head" key={day}><b>{DAY_NAMES[day]}</b><span>{day}</span></div>)}
        <div className="time-axis">
          {Array.from({ length: endHour - startHour + 1 }, (_, index) => (
            <span key={index} style={{ top: index * hourHeight }}>{String(startHour + index).padStart(2, "0")}:00</span>
          ))}
        </div>
        {DAYS.map((day) => (
          <div className="day-column" key={day} style={{ height: (endHour - startHour) * hourHeight }}>
            {Array.from({ length: endHour - startHour }, (_, index) => <i key={index} style={{ top: index * hourHeight }} />)}
            {events.filter((event) => event.day === day).map((event) => {
              const [start, end] = splitTime(event.time);
              const top = ((start - startHour * 60) / 60) * hourHeight;
              const height = Math.max(48, ((end - start) / 60) * hourHeight);
              const overlap = conflicts(events.filter((item) => item.crn !== event.crn), event).length > 0;
              return (
                <button
                  key={event.crn}
                  className={`timetable-event ${CATEGORY_CLASS[event.category]} ${overlap ? "overlap" : ""}`}
                  style={{ top, height }}
                  onClick={() => onRemove(event)}
                  title="点击从课表移除"
                >
                  <b>{event.code}</b>
                  <span>{event.section} · {event.time}</span>
                  <small>{event.building || ""} {event.room || ""}</small>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailDrawer({ course, onClose }) {
  if (!course) return null;
  const facts = [
    ["课程内容", course.content],
    ["工具 / 技术", course.tools],
    ["考核结构", course.assessment],
    ["考试", course.exam],
    ["Cheatsheet / 开卷", course.cheatsheet],
    ["工作量记录", course.workload],
  ];
  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(event) => event.stopPropagation()}>
        <button className="drawer-close" onClick={onClose}><Icon name="close" /></button>
        <div className={`drawer-kicker ${CATEGORY_CLASS[course.category]}`}>{CATEGORY_LABEL[course.category]}</div>
        <h2><span>{course.code}</span>{course.title}</h2>
        <p className="drawer-lead">官方资料与公开经验分开记录。考核和开闭卷安排以本学期 Canvas 为准。</p>
        <section className="fact-stack">
          <h3>官方课程信息</h3>
          {facts.map(([label, value]) => value && <div className="fact-row" key={label}><b>{label}</b><p>{value}</p></div>)}
          {course.importantNote && <div className="notice"><Icon name="info" /><p>{course.importantNote}</p></div>}
          <div className="source-buttons">
            {course.officialSource && <a href={course.officialSource} target="_blank" rel="noreferrer">官方课程页 <Icon name="arrow" /></a>}
          </div>
        </section>
        <section className="review-panel">
          <div className="section-title"><h3>公开经验记录</h3><span>{course.confidence || "置信度未标注"}</span></div>
          <p>{course.publicReview || "暂未找到足够可靠的公开课程体验。"}</p>
          {course.studentSources?.map((source) => (
            <a className="source-record" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
              <span>{source.title}</span><small>{source.author} · {source.date}</small><Icon name="arrow" />
            </a>
          ))}
          {course.publicSource && <a className="text-link" href={course.publicSource} target="_blank" rel="noreferrer">查看其他公开资料</a>}
        </section>
        <section>
          <h3>Section 明细</h3>
          <div className="detail-table">
            {course.sections.map((section) => (
              <div className="detail-section" key={section.crn}>
                <b>{section.section}</b><span>CRN {section.crn}</span>
                <span>{section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定时间"}</span>
                <span>{section.building || "—"} {section.room || ""}</span>
                <span>{section.instructor || "TBA"}</span>
                <small>{section.restrictions}</small>
              </div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}

function CommunityFeedback({ courses }) {
  const [courseCode, setCourseCode] = useState("IS5113");
  const [rating, setRating] = useState(5);
  const [workload, setWorkload] = useState("适中");
  const [term, setTerm] = useState("2026/27 Semester A");
  const [comment, setComment] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  function submitFeedback(event) {
    event.preventDefault();
    const course = courses.find((item) => item.code === courseCode);
    const body = [
      "## 课程评价",
      "",
      `- 课程：${courseCode} ${course?.title || ""}`,
      `- 综合评分：${rating}/5`,
      `- 工作量：${workload}`,
      `- 修读学期：${term || "未填写"}`,
      "",
      "### Comment",
      comment.trim(),
      "",
      sourceUrl.trim() ? `相关帖子或资料：${sourceUrl.trim()}` : "",
      "",
      "> 此评价通过 MSAIB 课程资料页提交，将作为公开的学生经验记录。",
    ].filter(Boolean).join("\n");
    const params = new URLSearchParams({
      title: `[课程评价] ${courseCode} · ${rating}星`,
      body,
    });
    window.open(`https://github.com/dddzzz123-dz/cityu-msaib-course-board/issues/new?${params.toString()}`, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="feedback-section" id="feedback">
      <div className="feedback-intro">
        <div><span className="section-index">03</span><span>COMMUNITY NOTES</span></div>
        <h2>留下你的课程评价</h2>
        <p>评分和 Comment 会进入公开的课程评价记录。请只分享课程体验，不要填写姓名、学号或教师的私人信息。</p>
        <div className="feedback-route">
          <b>提交方式</b>
          <p>填写后会打开 GitHub 的确认页面，需要登录后点击一次 Submit。网站不会取得你的账号密码。</p>
        </div>
      </div>
      <form className="feedback-form" onSubmit={submitFeedback}>
        <label>
          <span>课程</span>
          <select value={courseCode} onChange={(event) => setCourseCode(event.target.value)}>
            {courses.map((course) => <option value={course.code} key={course.code}>{course.code} · {course.title}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>综合评分</legend>
          <div className="rating-row">
            {[1, 2, 3, 4, 5].map((value) => (
              <button type="button" className={rating >= value ? "active" : ""} onClick={() => setRating(value)} aria-label={`${value} 星`} key={value}>★</button>
            ))}
            <b>{rating}.0</b>
          </div>
        </fieldset>
        <div className="feedback-pair">
          <label>
            <span>工作量</span>
            <select value={workload} onChange={(event) => setWorkload(event.target.value)}>
              <option>较轻</option><option>适中</option><option>较重</option><option>非常重</option>
            </select>
          </label>
          <label>
            <span>修读学期</span>
            <input value={term} onChange={(event) => setTerm(event.target.value)} />
          </label>
        </div>
        <label>
          <span>Comment</span>
          <textarea required minLength={8} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="例如：作业形式、考试难度、课堂节奏、适合什么背景的同学……" />
        </label>
        <label>
          <span>相关帖子或资料链接（选填）</span>
          <input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://" />
        </label>
        <button className="feedback-submit" type="submit">前往提交公开评价 <Icon name="arrow" /></button>
      </form>
    </section>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [day, setDay] = useState("All");
  const [selected, setSelected] = useState([]);
  const [detail, setDetail] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [exported, setExported] = useState(false);

  useEffect(() => {
    try {
    const stored = localStorage.getItem("msaib-selected-sections-v2");
      if (stored === null) {
        setSelected(DEFAULT_AI_CORE);
      } else {
        const saved = JSON.parse(stored);
        setSelected(Array.isArray(saved) ? saved : DEFAULT_AI_CORE);
      }
    } catch {
      setSelected(DEFAULT_AI_CORE);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("msaib-selected-sections-v2", JSON.stringify(selected));
  }, [selected, hydrated]);

  const selectedSections = useMemo(() => selected.map((crn) => {
    for (const course of data.courses) {
      const section = course.sections.find((item) => item.crn === crn);
      if (section) return { ...section, code: course.code, title: course.title, category: course.category };
    }
    return null;
  }).filter(Boolean), [selected]);

  const filtered = useMemo(() => data.courses.filter((course) => {
    const keywordMatch = `${course.code} ${course.title} ${course.tools || ""}`.toLowerCase().includes(query.toLowerCase());
    const categoryMatch = category === "All" || course.category === category;
    const dayMatch = day === "All" || course.sections.some((section) => section.day === day);
    return keywordMatch && categoryMatch && dayMatch;
  }), [query, category, day]);

  const selectedCourseCodes = [...new Set(selectedSections.filter((item) => item.credit > 0).map((item) => item.code))];
  const selectedCredits = selectedCourseCodes.reduce((sum, code) => sum + (data.courses.find((course) => course.code === code)?.credit || 0), 0);
  const occupiedWeekdays = new Set(selectedSections.map((item) => item.day).filter((item) => ["M", "T", "W", "R", "F"].includes(item)));
  const freeWeekdays = 5 - occupiedWeekdays.size;
  const overlapCount = selectedSections.reduce((sum, section, index) => sum + conflicts(selectedSections.slice(index + 1), section).length, 0);
  const xhsSources = useMemo(() => {
    const seen = new Set();
    const collected = [];
    for (const course of data.courses) {
      for (const source of course.studentSources || []) {
        if (!seen.has(source.url)) {
          seen.add(source.url);
          collected.push({ ...source, courses: [] });
        }
        const record = collected.find((item) => item.url === source.url);
        if (!record.courses.includes(course.code)) record.courses.push(course.code);
      }
    }
    return collected;
  }, []);

  function toggleSection(course, section) {
    const siblingCrns = new Set(course.sections.filter((item) => item.credit === section.credit).map((item) => item.crn));
    setSelected((current) => current.includes(section.crn)
      ? current.filter((crn) => crn !== section.crn)
      : [...current.filter((crn) => !siblingCrns.has(crn)), section.crn]);
  }

  function toggleCourse(course) {
    const courseCrns = new Set(course.sections.map((section) => section.crn));
    setSelected((current) => {
      if (current.some((crn) => courseCrns.has(crn))) {
        return current.filter((crn) => !courseCrns.has(crn));
      }
      const preferred = course.sections.find((section) => DEFAULT_AI_CORE.includes(section.crn))
        || course.sections.find((section) => section.credit > 0)
        || course.sections[0];
      return preferred ? [...current, preferred.crn] : current;
    });
  }

  async function handleExport() {
    const success = await exportTimetableImage(selectedSections, selectedCredits);
    if (success) {
      setExported(true);
      window.setTimeout(() => setExported(false), 1800);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top"><b>MSAIB</b><span>26A</span></a>
        <nav><a href="#planner">课表</a><a href="#courses">课程</a><a href="#feedback">评价</a><a href="#sources">资料来源</a></nav>
        <span className="update-chip">更新 2026-07-29</span>
      </header>

      <section className="intro" id="top">
        <div className="intro-title">
          <p>City University of Hong Kong</p>
          <h1>MSAIB Semester A<br />课程与课表</h1>
        </div>
        <div className="intro-note">
          <p>收录 2026/27 Semester A 在 Master Class Schedule 中找到、且限制包含 MSAIB 的课程与 Section。</p>
          <div className="intro-links">
            <a href="#courses">14 门课程</a><a href="#sources">官方与公开资料</a>
          </div>
        </div>
      </section>

      <section className="programme-strip">
        <div><b>毕业要求</b><span>30 credits</span></div>
        <div><b>AI Core</b><span>9 credits · 三门全修</span></div>
        <div><b>Business Core</b><span>9 credits · 六选三</span></div>
        <div><b>Electives</b><span>12 credits · 选四门</span></div>
      </section>

      <section className="core-preload">
        <div className="core-preload-copy">
          <span>AI CORE / 本学期</span>
          <h2>IS5113 与 IS5542 已预载</h2>
          <p>IS5542 默认采用周六 12:00 的 S02；可在课程列表切换到 S01。第三门 AI Core IS6423 本学期未找到开课记录。</p>
        </div>
        <button onClick={() => setSelected(DEFAULT_AI_CORE)}>恢复默认核心课</button>
      </section>

      <section className="planner-section" id="planner">
        <div className="section-heading">
          <div><span className="section-index">01</span><h2>课表</h2></div>
          <div className="planner-actions">
            <button className="export-button" disabled={selectedSections.length === 0} onClick={handleExport}>{exported ? "图片已保存" : "导出课表图片"}</button>
            <button className="clear-button" onClick={() => setSelected([])}>清空全部</button>
          </div>
        </div>
        <div className="stat-strip">
          <div><b>{selectedCourseCodes.length}</b><span>门课程</span></div>
          <div><b>{selectedCredits}</b><span>已排学分</span></div>
          <div className={freeWeekdays >= 4 ? "good" : ""}><b>{freeWeekdays}</b><span>工作日空闲天数</span></div>
          <div className={overlapCount ? "warning" : ""}><b>{overlapCount}</b><span>时间冲突</span></div>
          <p>{freeWeekdays >= 4 ? "当前周一至周五至少有 4 个完整无课日。" : "空闲天数只按整天无课计算。"}</p>
        </div>
        <div className="planner-workspace">
          <QuickCoursePicker
            courses={data.courses}
            selectedSections={selectedSections}
            onToggleCourse={toggleCourse}
            onToggleSection={toggleSection}
          />
          <Timetable selectedSections={selectedSections} onRemove={(section) => setSelected((current) => current.filter((crn) => crn !== section.crn))} />
        </div>
      </section>

      <section className="course-section" id="courses">
        <div className="section-heading course-title-row">
          <div><span className="section-index">02</span><h2>课程</h2></div>
          <p>这里是课程详细资料，包括考核信息、工具主题、Section 和公开经验。快速排课请使用上方课表旁的列表。</p>
        </div>
        <div className="filter-bar">
          <label className="search-box"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="课程代码、名称或工具" /></label>
          <div className="filter-group">
            {["All", "AI Core", "Business Core", "Elective"].map((item) => (
              <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item === "All" ? "全部" : CATEGORY_LABEL[item]}</button>
            ))}
          </div>
          <select value={day} onChange={(event) => setDay(event.target.value)}><option value="All">全部星期</option>{DAYS.map((item) => <option value={item} key={item}>{DAY_NAMES[item]}</option>)}</select>
        </div>
        <div className="course-grid">
          {filtered.map((course) => <CourseCard key={course.code} course={course} selectedSections={selectedSections} onToggle={toggleSection} onOpen={setDetail} />)}
        </div>
        {filtered.length === 0 && <div className="empty-state">没有符合当前筛选条件的课程。</div>}
      </section>

      <CommunityFeedback courses={data.courses} />

      <section className="sources-section" id="sources">
        <div className="section-heading sources-title">
          <div><span className="section-index">04</span><h2>资料来源</h2></div>
          <p>官方资料用于课程内容、学分与考核结构；小红书帖子只作为往届体验记录。</p>
        </div>
        <div className="source-summary">
          <div><b>{data.courses.filter((course) => course.officialSource).length}</b><span>官方课程页面</span></div>
          <div><b>{xhsSources.length + EXTRA_SOURCES.length}</b><span>小红书原帖</span></div>
          <div><b>36</b><span>课程 Sections</span></div>
        </div>
        <div className="source-columns">
          <div className="source-column">
            <h3>官方课程信息</h3>
            {data.courses.map((course) => (
              <div className="official-source-row" key={course.code}>
                <b>{course.code}</b><span>{course.title}</span>
                <div>{course.officialSource ? <a href={course.officialSource} target="_blank" rel="noreferrer">课程页</a> : <span>暂无公开页面</span>}</div>
              </div>
            ))}
          </div>
          <div className="source-column xhs-column">
            <h3>小红书帖子记录</h3>
            {EXTRA_SOURCES.map((source) => (
              <a className="xhs-source-card" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
                <span>{source.type}</span><h4>{source.title}</h4><p>{source.note}</p><Icon name="arrow" />
              </a>
            ))}
            {xhsSources.map((source) => (
              <a className="xhs-source-card" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
                <span>小红书 · {source.courses.join(" / ")}</span><h4>{source.title}</h4><p>{source.author} · {source.date}</p><Icon name="arrow" />
              </a>
            ))}
          </div>
        </div>
        <div className="source-note">
          <b>使用说明</b>
          <p>时间、Section、CRN、教师与教室来自 Master Class Schedule；培养方案结构按 DegreeWorks 整理；最终选课和考核要求以官方选课系统、Canvas 与 Programme Office 为准。</p>
        </div>
      </section>

      <footer><div className="brand"><b>MSAIB</b><span>26A</span></div><p>非 CityU 官方网站 · 资料整理页</p></footer>
      <DetailDrawer course={detail} onClose={() => setDetail(null)} />
    </main>
  );
}
