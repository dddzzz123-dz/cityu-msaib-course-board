"use client";

import { useEffect, useMemo, useState } from "react";
import data from "../data/courses.json";

const DAY_NAMES = { M: "周一", T: "周二", W: "周三", R: "周四", F: "周五", S: "周六" };
const DAYS = ["M", "T", "W", "R", "F", "S"];
const CATEGORY_LABEL = { "AI Core": "AI 核心", "Business Core": "商业核心", Elective: "选修" };
const CATEGORY_CLASS = { "AI Core": "ai", "Business Core": "business", Elective: "elective" };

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
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

function SectionLine({ course, section, chosen, selectedSections, onToggle }) {
  const clashes = conflicts(selectedSections.filter((item) => item.crn !== section.crn), section);
  const isCompanion = section.credit === 0;
  return (
    <div className={`section-line ${chosen ? "chosen" : ""}`}>
      <button
        className="section-toggle"
        onClick={() => onToggle(course, section)}
        aria-label={`${chosen ? "移除" : "加入"} ${course.code} ${section.section}`}
      >
        <span className="section-code">{section.section}</span>
        <span className="section-when">
          {section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定上课时间"}
        </span>
        <span className="section-teacher">{section.instructor || "Instructor TBA"}</span>
        {isCompanion && <span className="micro-tag">0 学分配套课</span>}
        {clashes.length > 0 && !chosen && <span className="clash-tag">与已选冲突</span>}
        <span className="round-action">{chosen ? <Icon name="check" /> : <Icon name="plus" />}</span>
      </button>
    </div>
  );
}

function CourseCard({ course, selectedSections, onToggle, onOpen }) {
  const selected = course.sections.filter((section) => selectedSections.some((item) => item.crn === section.crn));
  return (
    <article className={`course-card ${CATEGORY_CLASS[course.category]}`}>
      <button className="course-heading" onClick={() => onOpen(course)}>
        <span className="course-code">{course.code}</span>
        <span className="course-category">{CATEGORY_LABEL[course.category]}</span>
        <h3>{course.title}</h3>
        <span className="course-meta">{course.credit} credits · {course.sections.length} 个 Section</span>
        <span className="open-detail"><Icon name="arrow" /></span>
      </button>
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
  const hourHeight = 54;
  const events = selectedSections.filter((item) => item.day && item.time);
  return (
    <div className="timetable-shell">
      <div className="timetable">
        <div className="day-head empty" />
        {DAYS.map((day) => <div className="day-head" key={day}><span>{DAY_NAMES[day]}</span><small>{day}</small></div>)}
        <div className="time-axis">
          {Array.from({ length: endHour - startHour + 1 }, (_, index) => (
            <span key={index} style={{ top: index * hourHeight }}>{String(startHour + index).padStart(2, "0")}:00</span>
          ))}
        </div>
        {DAYS.map((day) => (
          <div className="day-column" key={day} style={{ height: (endHour - startHour) * hourHeight }}>
            {Array.from({ length: endHour - startHour }, (_, index) => (
              <i key={index} style={{ top: index * hourHeight }} />
            ))}
            {events.filter((event) => event.day === day).map((event) => {
              const [start, end] = splitTime(event.time);
              const top = ((start - startHour * 60) / 60) * hourHeight;
              const height = Math.max(46, ((end - start) / 60) * hourHeight);
              const overlap = conflicts(events.filter((item) => item.crn !== event.crn), event).length > 0;
              return (
                <button
                  key={event.crn}
                  className={`timetable-event ${CATEGORY_CLASS[event.category]} ${overlap ? "overlap" : ""}`}
                  style={{ top, height }}
                  onClick={() => onRemove(event)}
                  title="点击移除"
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
    ["工作量信号", course.workload],
  ];
  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside className="drawer" onMouseDown={(event) => event.stopPropagation()}>
        <button className="drawer-close" onClick={onClose}><Icon name="close" /></button>
        <div className={`drawer-kicker ${CATEGORY_CLASS[course.category]}`}>{CATEGORY_LABEL[course.category]}</div>
        <h2><span>{course.code}</span>{course.title}</h2>
        <p className="drawer-lead">以下把当前官方资料与公开经验分开呈现；历史班次不能替代本学期 Canvas 说明。</p>
        <section className="fact-stack">
          <h3>官方 / 当前资料</h3>
          {facts.map(([label, value]) => value && (
            <div className="fact-row" key={label}><b>{label}</b><p>{value}</p></div>
          ))}
          {course.importantNote && <div className="notice"><Icon name="info" /><p>{course.importantNote}</p></div>}
          <div className="source-buttons">
            {course.officialSource && <a href={course.officialSource} target="_blank" rel="noreferrer">官方课程页 <Icon name="arrow" /></a>}
            {course.aimsUrl && <a href={course.aimsUrl} target="_blank" rel="noreferrer">AIMS 课程页 <Icon name="arrow" /></a>}
          </div>
        </section>
        <section className="review-panel">
          <div className="section-title">
            <h3>公开经验记录</h3>
            <span>{course.confidence || "置信度未标注"}</span>
          </div>
          <p>{course.publicReview || "暂未找到足够可靠的公开课程体验。"}</p>
          {course.studentSources?.map((source) => (
            <a className="source-record" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
              <span>{source.title}</span><small>{source.author} · {source.date}</small><Icon name="arrow" />
            </a>
          ))}
          {course.publicSource && <a className="text-link" href={course.publicSource} target="_blank" rel="noreferrer">查看公开参考资料</a>}
        </section>
        <section>
          <h3>Section 明细</h3>
          <div className="detail-table">
            {course.sections.map((section) => (
              <div className="detail-section" key={section.crn}>
                <b>{section.section}</b>
                <span>CRN {section.crn}</span>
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
      const saved = JSON.parse(localStorage.getItem("msaib-selected-sections") || "[]");
      setSelected(Array.isArray(saved) ? saved : []);
    } catch {
      setSelected([]);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("msaib-selected-sections", JSON.stringify(selected));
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

  function toggleSection(course, section) {
    setSelected((current) => current.includes(section.crn)
      ? current.filter((crn) => crn !== section.crn)
      : [...current, section.crn]);
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top"><span>城</span><b>MSAIB 选课板</b></a>
        <nav>
          <a href="#planner">排课板</a>
          <a href="#courses">课程库</a>
          <a href="#method">资料说明</a>
        </nav>
        <span className="term-chip">2026/27 · SEM A</span>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">CITYU · MSc Artificial Intelligence in Business</p>
          <h1>先把一周<br/><em>留出空白。</em></h1>
          <p className="hero-intro">从 Master Class Schedule 整理的 14 门 MSAIB 可选课程。把 Section 放进课表，检查冲突、学分结构与可实习工作日。</p>
          <div className="hero-actions">
            <a className="primary-action" href="#planner">开始排课 <span>↓</span></a>
            <a className="quiet-action" href="#method">这份资料怎么来的</a>
          </div>
        </div>
        <div className="hero-ledger" aria-label="课程数据摘要">
          <div className="ledger-number"><span>14</span><small>本学期课程</small></div>
          <div className="ledger-number"><span>36</span><small>MSAIB Sections</small></div>
          <div className="ledger-note">
            <b>30 credits</b>
            <p>AI Core 9 + Business Core 9 + Electives 12</p>
          </div>
          <div className="stamp">更新于<br/>29 JUL 2026</div>
        </div>
      </section>

      <section className="planner-section" id="planner">
        <div className="section-heading">
          <div><p className="eyebrow">WEEKLY BOARD</p><h2>我的一周</h2></div>
          <button className="clear-button" onClick={() => setSelected([])}>清空已选</button>
        </div>
        <div className="stat-strip">
          <div><span>{selectedCourseCodes.length}</span><p>门课程</p></div>
          <div><span>{selectedCredits}</span><p>已排学分</p></div>
          <div className={freeWeekdays >= 4 ? "good" : ""}><span>{freeWeekdays}</span><p>周一至周五空闲日</p></div>
          <div className={overlapCount ? "warning" : ""}><span>{overlapCount}</span><p>时间冲突</p></div>
          <p className="stat-note">{selectedSections.length === 0 ? "从下方课程库加入 Section" : freeWeekdays >= 4 ? "当前安排可保留至少 4 个完整工作日" : "这里仅计算整天无课，不代表实习单位一定接受"}</p>
        </div>
        <Timetable selectedSections={selectedSections} onRemove={(section) => setSelected((current) => current.filter((crn) => crn !== section.crn))} />
        {selectedSections.some((item) => !item.day) && (
          <div className="floating-note"><Icon name="info" />已选课程中含无固定时间的项目课，未计入网格与空闲日。</div>
        )}
      </section>

      <section className="course-section" id="courses">
        <div className="section-heading course-title-row">
          <div><p className="eyebrow">COURSE INDEX</p><h2>课程与 Section</h2></div>
          <p>点击课程标题查看考核、公开经验与原始来源；点击 Section 加入课表。</p>
        </div>
        <div className="filter-bar">
          <label className="search-box"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索课程代码、名称或工具" /></label>
          <div className="filter-group">
            {["All", "AI Core", "Business Core", "Elective"].map((item) => (
              <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item === "All" ? "全部" : CATEGORY_LABEL[item]}</button>
            ))}
          </div>
          <select value={day} onChange={(event) => setDay(event.target.value)} aria-label="按星期筛选">
            <option value="All">全部星期</option>
            {DAYS.map((item) => <option value={item} key={item}>{DAY_NAMES[item]}</option>)}
          </select>
        </div>
        <div className="course-grid">
          {filtered.map((course) => <CourseCard key={course.code} course={course} selectedSections={selectedSections} onToggle={toggleSection} onOpen={setDetail} />)}
        </div>
        {filtered.length === 0 && <div className="empty-state">没有符合当前筛选条件的课程。</div>}
      </section>

      <section className="method-section" id="method">
        <div className="method-title"><p className="eyebrow">SOURCE NOTES</p><h2>信息可以分享，<br/>结论必须有边界。</h2></div>
        <div className="method-grid">
          <div><span>01</span><h3>开课事实</h3><p>时间、Section、CRN、教师、教室与名额来自 CityU Master Class Schedule，并只保留限制中包含 MSAIB 的班次。</p></div>
          <div><span>02</span><h3>培养方案</h3><p>课程类别与毕业学分结构按 DegreeWorks 记录整理；本页不替代正式学业审核或项目办意见。</p></div>
          <div><span>03</span><h3>公开经验</h3><p>风评、历史开闭卷与 cheatsheet 规则单独标注来源和年份，不把往届经验写成本学期承诺。</p></div>
        </div>
        <div className="reference-row">
          <p>产品结构参考</p>
          {data.meta.inspiration.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.title}<Icon name="arrow" /></a>)}
        </div>
      </section>

      <footer>
        <div className="brand"><span>城</span><b>MSAIB 选课板</b></div>
        <p>非 CityU 官方网站 · 数据更新于 2026-07-29 · 最终以 AIMS / Canvas / Programme Office 为准</p>
      </footer>
      <DetailDrawer course={detail} onClose={() => setDetail(null)} />
    </main>
  );
}
