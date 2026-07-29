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
    note: "我们根据 AIMS Master Class Schedule 整理的课程清单",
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
      <div className="card-sources">
        {course.officialSource && <a href={course.officialSource} target="_blank" rel="noreferrer">官方课程页 <Icon name="arrow" /></a>}
        {course.aimsUrl && <a href={course.aimsUrl} target="_blank" rel="noreferrer">AIMS <Icon name="arrow" /></a>}
        {xhsCount > 0 && <button onClick={() => onOpen(course)}>小红书原帖 {xhsCount}</button>}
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

function Timetable({ selectedSections, onRemove }) {
  const startHour = 9;
  const endHour = 22;
  const hourHeight = 52;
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
            {course.aimsUrl && <a href={course.aimsUrl} target="_blank" rel="noreferrer">AIMS 课程页 <Icon name="arrow" /></a>}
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

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [day, setDay] = useState("All");
  const [selected, setSelected] = useState([]);
  const [detail, setDetail] = useState(null);
  const [hydrated, setHydrated] = useState(false);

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
    setSelected((current) => current.includes(section.crn)
      ? current.filter((crn) => crn !== section.crn)
      : [...current, section.crn]);
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top"><b>MSAIB</b><span>26A</span></a>
        <nav><a href="#planner">课表</a><a href="#courses">课程</a><a href="#sources">资料来源</a></nav>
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
          <button className="clear-button" onClick={() => setSelected([])}>清空全部</button>
        </div>
        <div className="stat-strip">
          <div><b>{selectedCourseCodes.length}</b><span>门课程</span></div>
          <div><b>{selectedCredits}</b><span>已排学分</span></div>
          <div className={freeWeekdays >= 4 ? "good" : ""}><b>{freeWeekdays}</b><span>工作日空闲天数</span></div>
          <div className={overlapCount ? "warning" : ""}><b>{overlapCount}</b><span>时间冲突</span></div>
          <p>{freeWeekdays >= 4 ? "当前周一至周五至少有 4 个完整无课日。" : "空闲天数只按整天无课计算。"}</p>
        </div>
        <Timetable selectedSections={selectedSections} onRemove={(section) => setSelected((current) => current.filter((crn) => crn !== section.crn))} />
      </section>

      <section className="course-section" id="courses">
        <div className="section-heading course-title-row">
          <div><span className="section-index">02</span><h2>课程</h2></div>
          <p>课程卡片直接列出官方考核信息、工具主题和资料链接。点击标题查看完整记录。</p>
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

      <section className="sources-section" id="sources">
        <div className="section-heading sources-title">
          <div><span className="section-index">03</span><h2>资料来源</h2></div>
          <p>官方资料用于课程内容、学分与考核结构；小红书帖子只作为往届体验记录。</p>
        </div>
        <div className="source-summary">
          <div><b>{data.courses.filter((course) => course.officialSource).length}</b><span>官方课程页面</span></div>
          <div><b>{xhsSources.length + EXTRA_SOURCES.length}</b><span>小红书原帖</span></div>
          <div><b>36</b><span>AIMS Sections</span></div>
        </div>
        <div className="source-columns">
          <div className="source-column">
            <h3>官方课程信息</h3>
            {data.courses.map((course) => (
              <div className="official-source-row" key={course.code}>
                <b>{course.code}</b><span>{course.title}</span>
                <div>{course.officialSource && <a href={course.officialSource} target="_blank" rel="noreferrer">课程页</a>}<a href={course.aimsUrl} target="_blank" rel="noreferrer">AIMS</a></div>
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
          <p>时间、Section、CRN、教师与教室来自 Master Class Schedule；培养方案结构按 DegreeWorks 整理；最终选课和考核要求以 AIMS、Canvas 与 Programme Office 为准。</p>
        </div>
      </section>

      <footer><div className="brand"><b>MSAIB</b><span>26A</span></div><p>非 CityU 官方网站 · 资料整理页</p></footer>
      <DetailDrawer course={detail} onClose={() => setDetail(null)} />
    </main>
  );
}
