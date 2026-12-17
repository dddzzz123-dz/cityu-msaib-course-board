"use client";

import { useEffect, useMemo, useState } from "react";
import data from "../data/courses.json";

const DAY_NAMES = { M: "周一", T: "周二", W: "周三", R: "周四", F: "周五", S: "周六" };
const DAYS = ["M", "T", "W", "R", "F", "S"];
const CATEGORY_LABEL = { "AI Core": "AI Core", "Business Core": "Business Core", Elective: "Elective" };
const CATEGORY_CLASS = { "AI Core": "ai", "Business Core": "business", Elective: "elective" };
const DEFAULT_SELECTIONS = data.meta.defaultSelections;
const REQUIREMENTS = data.meta.requirements;
const TERM_ORDER = ["A", "B"];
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

function sourcePlatform(source) {
  if (source.type) return source.type;
  if (source.url?.includes("xiaohongshu.com")) return "小红书";
  if (source.url?.includes("avalonc.github.io/MScBIS")) return "BIS Navigator";
  return "学生资料";
}

function exportTimetableImage(selectedSections, selectedCredits, term) {
  const canvas = document.createElement("canvas");
  const width = 1800;
  const timetableHeight = 1280;
  const crnEntries = Array.from(
    new Map(
      selectedSections
        .filter((item) => item.credit > 0)
        .map((item) => [item.code, item]),
    ).values(),
  ).sort((a, b) => a.code.localeCompare(b.code));
  const crnColumnCount = 5;
  const crnRowCount = Math.max(1, Math.ceil(crnEntries.length / crnColumnCount));
  const crnPanelHeight = 130 + crnRowCount * 92 + (crnRowCount - 1) * 16;
  const height = timetableHeight + crnPanelHeight;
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
  ctx.fillText(`2026/27 SEMESTER ${term}`, 62, 132);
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
  ctx.fillText(`课程时间来自 CityU Master Class Schedule · 数据更新 ${data.meta.updated}`, 60, 1225);

  const crnPanelTop = timetableHeight;
  const crnPanelLeft = 60;
  const crnPanelRight = 60;
  const crnCardGap = 16;
  const crnCardWidth = (width - crnPanelLeft - crnPanelRight - crnCardGap * (crnColumnCount - 1)) / crnColumnCount;
  const crnCardHeight = 92;

  ctx.fillStyle = ink;
  ctx.fillRect(0, crnPanelTop, width, crnPanelHeight);
  ctx.strokeStyle = "#baf43c";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(0, crnPanelTop + 1.5);
  ctx.lineTo(width, crnPanelTop + 1.5);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#b9ddff";
  ctx.font = '700 17px "Cascadia Mono", monospace';
  ctx.fillText("COURSE / SECTION / CRN", crnPanelLeft, crnPanelTop + 43);
  ctx.fillStyle = "#ffffff";
  ctx.font = '800 28px "Microsoft YaHei", sans-serif';
  ctx.fillText("选课信息", crnPanelLeft, crnPanelTop + 78);
  ctx.fillStyle = "#baf43c";
  ctx.font = '600 17px "Microsoft YaHei", sans-serif';
  ctx.textAlign = "right";
  ctx.fillText("选完课后可裁掉本栏", width - crnPanelRight, crnPanelTop + 67);
  ctx.textAlign = "left";

  crnEntries.forEach((entry, index) => {
    const column = index % crnColumnCount;
    const row = Math.floor(index / crnColumnCount);
    const x = crnPanelLeft + column * (crnCardWidth + crnCardGap);
    const y = crnPanelTop + 104 + row * (crnCardHeight + crnCardGap);
    const accent = colors[CATEGORY_CLASS[entry.category]] || "#ffffff";

    ctx.fillStyle = "#f7f7f4";
    ctx.fillRect(x, y, crnCardWidth, crnCardHeight);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, 10, crnCardHeight);
    ctx.strokeStyle = "#f7f7f4";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, crnCardWidth, crnCardHeight);

    ctx.fillStyle = ink;
    ctx.font = '800 23px "Cascadia Mono", monospace';
    ctx.fillText(entry.code, x + 28, y + 34);
    ctx.font = '700 16px "Cascadia Mono", monospace';
    ctx.fillStyle = "#555555";
    ctx.fillText(`SECTION ${entry.section || "—"}`, x + 28, y + 63);
    ctx.fillStyle = ink;
    ctx.font = '800 18px "Cascadia Mono", monospace';
    ctx.textAlign = "right";
    ctx.fillText(`CRN ${entry.crn || "—"}`, x + crnCardWidth - 22, y + 62);
    ctx.textAlign = "left";
  });

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(false);
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = `CityU-MSAIB-Semester-${term}-课表.png`;
      link.click();
      URL.revokeObjectURL(url);
      resolve(true);
    }, "image/png");
  });
}

function drawYearTerm(ctx, sections, term, x, y, width, height) {
  const startHour = 9;
  const endHour = 22;
  const headerHeight = 54;
  const timeWidth = 56;
  const dayWidth = (width - timeWidth) / DAYS.length;
  const hourHeight = (height - headerHeight) / (endHour - startHour);
  const colors = { ai: "#baf43c", business: "#ffd49d", elective: "#b9ddff" };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = "#171717";
  ctx.fillRect(x, y, timeWidth, headerHeight);
  ctx.fillStyle = "#ffffff";
  ctx.font = '800 22px "Cascadia Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText(`SEM ${term}`, x + timeWidth / 2, y + 34);

  DAYS.forEach((day, index) => {
    const dayX = x + timeWidth + index * dayWidth;
    ctx.fillStyle = index % 2 ? "#ffffff" : "#e6edff";
    ctx.fillRect(dayX, y, dayWidth, headerHeight);
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 1;
    ctx.strokeRect(dayX, y, dayWidth, headerHeight);
    ctx.fillStyle = "#171717";
    ctx.font = '800 17px "Microsoft YaHei", sans-serif';
    ctx.fillText(DAY_NAMES[day], dayX + dayWidth / 2, y + 33);
  });

  for (let hour = startHour; hour <= endHour; hour += 1) {
    const lineY = y + headerHeight + (hour - startHour) * hourHeight;
    ctx.strokeStyle = hour === endHour ? "#171717" : "#d1d1cb";
    ctx.lineWidth = hour === endHour ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, lineY);
    ctx.lineTo(x + width, lineY);
    ctx.stroke();
    if (hour < endHour && hour % 2 === 1) {
      ctx.fillStyle = "#62625d";
      ctx.font = '600 12px "Cascadia Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText(`${hour}:00`, x + timeWidth - 8, lineY + 5);
    }
  }

  sections.filter((item) => item.day && item.time).forEach((event) => {
    const [start, end] = splitTime(event.time);
    const eventX = x + timeWidth + DAYS.indexOf(event.day) * dayWidth + 4;
    const eventY = y + headerHeight + ((start - startHour * 60) / 60) * hourHeight + 3;
    const eventWidth = dayWidth - 8;
    const eventHeight = Math.max(30, ((end - start) / 60) * hourHeight - 6);
    ctx.fillStyle = colors[CATEGORY_CLASS[event.category]];
    roundedRect(ctx, eventX, eventY, eventWidth, eventHeight, 6);
    ctx.fill();
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.rect(eventX + 5, eventY + 3, eventWidth - 10, eventHeight - 6);
    ctx.clip();
    ctx.fillStyle = "#171717";
    ctx.textAlign = "left";
    ctx.font = '800 14px "Cascadia Mono", monospace';
    ctx.fillText(event.code, eventX + 7, eventY + 17);
    if (eventHeight > 36) {
      ctx.font = '700 10px "Microsoft YaHei", sans-serif';
      ctx.fillText(`${event.section} · ${event.time.split(" - ")[0]}`, eventX + 7, eventY + 32);
    }
    ctx.restore();
  });
  ctx.textAlign = "left";
}

function exportYearPlanImage(selectionsByTerm, yearly) {
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1540;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f7f7f4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#171717";
  ctx.fillRect(0, 0, canvas.width, 170);
  ctx.fillStyle = "#ffffff";
  ctx.font = '800 62px "Microsoft YaHei", sans-serif';
  ctx.fillText("MSAIB 全年安排", 58, 82);
  ctx.fillStyle = "#b9ddff";
  ctx.font = '700 22px "Cascadia Mono", monospace';
  ctx.fillText("2026 / 27 · SEMESTER A + B", 60, 126);

  const metrics = [
    ["总学分", yearly.total, REQUIREMENTS.totalCredits],
    ["AI Core", yearly.ai, REQUIREMENTS.aiCore.credits],
    ["Business Core", yearly.business, REQUIREMENTS.businessCore.credits],
    ["Elective", yearly.elective, REQUIREMENTS.electives.credits],
  ];
  metrics.forEach(([label, value, target], index) => {
    const cardX = 60 + index * 420;
    ctx.fillStyle = index === 0 ? "#baf43c" : "#ffffff";
    ctx.fillRect(cardX, 205, 390, 110);
    ctx.strokeStyle = "#171717";
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX, 205, 390, 110);
    ctx.fillStyle = "#171717";
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(label, cardX + 20, 237);
    ctx.font = '800 35px "Cascadia Mono", monospace';
    ctx.fillText(`${value} / ${target}`, cardX + 20, 285);
  });

  drawYearTerm(ctx, selectionsByTerm.A, "A", 60, 355, 1680, 520);
  drawYearTerm(ctx, selectionsByTerm.B, "B", 60, 920, 1680, 520);
  ctx.fillStyle = "#555555";
  ctx.font = '500 16px "Microsoft YaHei", sans-serif';
  ctx.fillText(`课程时间来自 CityU Master Class Schedule · 数据更新 ${data.meta.updated}`, 60, 1490);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(false);
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = "CityU-MSAIB-2026-27-全年安排.png";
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
    lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6Z",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function SectionAvailability({ section, className = "" }) {
  const available = section.available ?? "—";
  const capacity = section.capacity ?? "—";
  const waitlist = section.waitlistAvailable ?? "—";
  return (
    <span className={`section-availability ${className}`.trim()}>
      <span><b>Avail</b>{available}</span>
      <span><b>Cap</b>{capacity}</span>
      <span><b>Waitlist Avail</b>{waitlist}</span>
      <span><b>WEB</b>{section.web ?? "—"}</span>
    </span>
  );
}

function SeatSnapshot({ termMeta, compact = false }) {
  if (!termMeta?.availabilityAsOf) return null;
  return (
    <div className={`seat-snapshot ${compact ? "compact" : ""}`} role="note">
      <span>名额数据截至</span>
      <b>{termMeta.availabilityAsOf}</b>
      <small>{termMeta.availabilityTimeZone}</small>
    </div>
  );
}

function SectionLine({ course, section, chosen, selectedSections, onToggle }) {
  const clashes = conflicts(selectedSections.filter((item) => item.crn !== section.crn), section);
  const registrationLock = section.registrationLock;
  return (
    <div className={`section-line ${chosen ? "chosen" : ""} ${registrationLock ? "registration-locked" : ""}`}>
      <button className="section-toggle" onClick={() => onToggle(course, section)}>
        <span className="section-code">{section.section}</span>
        <span className="section-when">{section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定上课时间"}</span>
        <span className="section-teacher">{section.instructor || "Instructor TBA"}</span>
        <SectionAvailability section={section} />
        {section.credit === 0 && <span className="micro-tag">0 学分配套课</span>}
        {clashes.length > 0 && !chosen && <span className="clash-tag">时间冲突</span>}
        {registrationLock && <span className="registration-tag"><Icon name="lock" />暂停网选 · 9/1 12:00开放</span>}
        <span className="round-action">{chosen ? <Icon name="check" /> : <Icon name="plus" />}</span>
      </button>
    </div>
  );
}

function CourseCard({ course, selectedSections, onToggle, onOpen }) {
  const selected = course.sections.filter((section) => selectedSections.some((item) => item.crn === section.crn));
  const reviewSourceCount = course.studentSources?.length || 0;
  const lockedSectionCount = course.sections.filter((section) => section.registrationLock).length;
  return (
    <article className={`course-card ${CATEGORY_CLASS[course.category]}`}>
      <div className="course-topline">
        <span className="course-code">{course.code}</span>
        <span className="course-category">{CATEGORY_LABEL[course.category]}</span>
        {course.category === "AI Core" && <span className="core-mark">本学期核心课</span>}
        {lockedSectionCount > 0 && <span className="registration-summary">{lockedSectionCount}/{course.sections.length} Sections 暂停网选</span>}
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
        <div><b>评价总结</b></div>
        <p>{reviewSourceCount > 0 ? course.publicReview : "暂未找到相关帖子。"}</p>
        {reviewSourceCount > 0 && (
          <div className="card-originals">
            <span>相关来源</span>
            {course.studentSources.map((source, index) => (
              <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>来源 {index + 1}<Icon name="arrow" /></a>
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

function QuickCoursePicker({ courses, selectedSections, onToggleSection, otherTermCodes, otherTerm, registrationNotice, termMeta }) {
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
        <p>展开课程，再选择要加入课表的 Section。</p>
        <SeatSnapshot termMeta={termMeta} compact />
        {registrationNotice && (
          <div className="quick-registration-alert">
            <Icon name="lock" />
            <span><b>9/1 12:00前临时限制</b>{registrationNotice.lockedCrns.length} 个 Section 已标注；仍可加入模拟课表。</span>
          </div>
        )}
      </div>
      <div className="quick-picker-scroll">
        {groups.map((group) => (
          <section className="quick-group" key={group}>
            <h4>{CATEGORY_LABEL[group]}</h4>
            {courses.filter((course) => course.category === group).map((course) => {
              const selected = selectedSections.filter((item) => item.code === course.code);
              const selectedMain = selected.find((item) => item.credit > 0) || selected[0];
              const isExpanded = expanded.includes(course.code);
              const arrangedElsewhere = otherTermCodes.has(course.code);
              return (
                <div className={`quick-course ${selected.length ? "selected" : ""} ${arrangedElsewhere ? "other-term" : ""}`} key={course.code}>
                  <div className="quick-course-line">
                    <button className="quick-course-info" onClick={() => toggleExpanded(course.code)} aria-expanded={isExpanded}>
                      <b>{course.code}</b>
                      <span>{course.title}</span>
                      <small>{selectedMain
                        ? `${selectedMain.section} · ${selectedMain.day ? DAY_NAMES[selectedMain.day] : "无固定时间"}`
                        : arrangedElsewhere ? `已安排在 Semester ${otherTerm}` : `${course.credit} 学分`}</small>
                    </button>
                    <button className="quick-expand" onClick={() => toggleExpanded(course.code)} aria-label={`${isExpanded ? "收起" : "展开"} ${course.code} 的时间`}>
                      <span className={`quick-chevron ${isExpanded ? "expanded" : ""}`} aria-hidden="true" />
                    </button>
                  </div>
                  {isExpanded && (
                    <div className="quick-sections">
                      {course.sections.map((section) => {
                        const chosen = selectedSections.some((item) => item.crn === section.crn);
                        return (
                          <button className={`${chosen ? "chosen" : ""} ${section.registrationLock ? "registration-locked" : ""}`} onClick={() => onToggleSection(course, section)} key={section.crn}>
                            <b>{section.section}</b>
                            <span>{section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定时间"}</span>
                            <small>{section.registrationLock ? "暂停网选 · 9/1 12:00开放" : `${section.building || ""} ${section.room || ""}`}</small>
                            <SectionAvailability section={section} className="quick-section-availability" />
                            <span className="quick-section-action" aria-hidden="true">
                              <Icon name={chosen ? "check" : "plus"} />
                            </span>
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

function DetailDrawer({ course, onClose, termMeta }) {
  if (!course) return null;
  const facts = [
    ["课程内容", course.content],
    ["工具 / 技术", course.tools],
    ["Prerequisite", course.prerequisites],
    ["Precursor", course.precursors],
    ["互斥课程", course.exclusiveCourse],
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
          <div className="section-title"><h3>评价总结</h3></div>
          <p>{course.studentSources?.length > 0 ? course.publicReview : "暂未找到相关帖子。"}</p>
          {course.studentSources?.map((source) => (
            <a className="source-record" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
              <span>{source.title}</span><small>{source.author} · {source.date}</small><Icon name="arrow" />
            </a>
          ))}
        </section>
        <section>
          <div className="detail-section-heading"><h3>Section 明细</h3><SeatSnapshot termMeta={termMeta} /></div>
          <div className="detail-table">
            {course.sections.map((section) => (
              <div className={`detail-section ${section.registrationLock ? "registration-locked" : ""}`} key={section.crn}>
                <b>{section.section}</b><span>CRN {section.crn}</span>
                <span>{section.day ? `${DAY_NAMES[section.day]} ${section.time}` : "无固定时间"}</span>
                <span>{section.building || "—"} {section.room || ""}</span>
                <span>{section.instructor || "TBA"}</span>
                <SectionAvailability section={section} className="detail-section-availability" />
                {section.registrationLock && <span className="detail-registration-lock"><Icon name="lock" />暂停网选至 9/1 12:00；可继续模拟排课</span>}
                <small>{section.restrictions}</small>
              </div>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}

function CommunityFeedback() {
  const [submitted, setSubmitted] = useState(false);
  const [formVersion, setFormVersion] = useState(0);

  /* Reading the previous client-only selection is the hydration boundary for this static page. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const loadEmbeds = () => window.Tally?.loadEmbeds?.();
    const existing = document.querySelector('script[src="https://tally.so/widgets/embed.js"]');
    if (existing) {
      existing.addEventListener("load", loadEmbeds, { once: true });
      loadEmbeds();
      return () => existing.removeEventListener("load", loadEmbeds);
    }
    const script = document.createElement("script");
    script.src = "https://tally.so/widgets/embed.js";
    script.async = true;
    script.onload = loadEmbeds;
    document.body.appendChild(script);
    return () => {
      script.onload = null;
    };
  }, []);

  useEffect(() => {
    function handleTallyMessage(event) {
      if (event.origin !== "https://tally.so" || typeof event.data !== "string") return;
      if (event.data.includes("Tally.FormSubmitted")) setSubmitted(true);
    }
    window.addEventListener("message", handleTallyMessage);
    return () => window.removeEventListener("message", handleTallyMessage);
  }, []);

  useEffect(() => {
    if (formVersion === 0) return undefined;
    const timer = window.setTimeout(() => window.Tally?.loadEmbeds?.(), 0);
    return () => window.clearTimeout(timer);
  }, [formVersion]);

  function startAnotherReview() {
    setSubmitted(false);
    setFormVersion((current) => current + 1);
    window.requestAnimationFrame(() => {
      document.querySelector(".tally-embed-shell")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <section className="feedback-section" id="feedback">
      <div className="feedback-intro">
        <div><span className="section-index">03</span><span>COMMUNITY NOTES</span></div>
        <h2>留下你的课程评价</h2>
        <p>评分和 Comment 会进入公开的课程评价记录。请只分享课程体验，不要填写姓名、学号或教师的私人信息。</p>
        <div className="feedback-route">
          <b>提交方式</b>
          <p>表单由 Tally 保存，提交者不需要注册或登录。评价会先经过整理，再用于补充课程资料。</p>
        </div>
      </div>
      <div className="tally-embed-shell">
        <iframe
          key={formVersion}
          data-tally-src="https://tally.so/embed/aQ1gJW?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1"
          loading="lazy"
          width="100%"
          height="900"
          frameBorder="0"
          marginHeight="0"
          marginWidth="0"
          title="MSAIB Course Reviews"
        />
        {submitted && (
          <div className="another-review" role="status">
            <div><b>这门课的评价已提交</b><span>如果你还修过其他课程，可以继续填写下一门。</span></div>
            <button type="button" onClick={startAnotherReview}>继续评价另一门课程 <Icon name="arrow" /></button>
          </div>
        )}
      </div>
    </section>
  );
}

function resolveTermSelections(selectionMap, term) {
  return (selectionMap[term] || []).map((crn) => {
    for (const course of data.courses) {
      const section = course.offerings?.[term]?.sections.find((item) => item.crn === crn);
      if (section) return { ...section, code: course.code, title: course.title, category: course.category };
    }
    return null;
  }).filter(Boolean);
}

function termCourse(course, term, registrationNotice) {
  const offering = course.offerings?.[term];
  if (!offering) return null;
  const lockedCrns = new Set(registrationNotice?.lockedCrns || []);
  return {
    ...course,
    ...offering,
    sections: offering.sections.map((section) => ({
      ...section,
      registrationLock: lockedCrns.has(section.crn) ? registrationNotice : null,
    })),
  };
}

function RegistrationNotice({ notice }) {
  if (!notice) return null;
  return (
    <div className="registration-notice" role="note">
      <div className="registration-notice-mark"><Icon name="lock" /><span>REGISTRATION NOTICE</span></div>
      <div><b>{notice.title}</b><p>{notice.message}</p></div>
      <strong>恢复时间<span>{notice.effectiveUntilLabel}</span></strong>
    </div>
  );
}

export default function Home() {
  const [activeTerm, setActiveTerm] = useState("B");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("AI Core");
  const [day, setDay] = useState("All");
  const [selectedByTerm, setSelectedByTerm] = useState(DEFAULT_SELECTIONS);
  const [detail, setDetail] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const [exported, setExported] = useState(false);
  const [yearExported, setYearExported] = useState(false);
  const [currentTime, setCurrentTime] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("msaib-selected-sections-v3");
      if (stored) {
        const saved = JSON.parse(stored);
        setSelectedByTerm({
          A: Array.isArray(saved.A) ? saved.A : DEFAULT_SELECTIONS.A,
          B: Array.isArray(saved.B) ? saved.B : DEFAULT_SELECTIONS.B,
        });
      } else {
        const legacy = localStorage.getItem("msaib-selected-sections-v2");
        const oldA = legacy ? JSON.parse(legacy) : DEFAULT_SELECTIONS.A;
        setSelectedByTerm({ A: Array.isArray(oldA) ? oldA : DEFAULT_SELECTIONS.A, B: DEFAULT_SELECTIONS.B });
      }
    } catch {
      setSelectedByTerm(DEFAULT_SELECTIONS);
    }
    setCurrentTime(Date.now());
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (hydrated) localStorage.setItem("msaib-selected-sections-v3", JSON.stringify(selectedByTerm));
  }, [selectedByTerm, hydrated]);

  const termMeta = data.meta.terms[activeTerm];
  const otherTerm = activeTerm === "A" ? "B" : "A";
  const configuredRegistrationNotice = data.meta.registrationNotices?.[activeTerm];
  const registrationNotice = configuredRegistrationNotice
    && (currentTime === null || currentTime < Date.parse(configuredRegistrationNotice.effectiveUntil))
    ? configuredRegistrationNotice
    : null;
  const courses = useMemo(
    () => data.courses.map((course) => termCourse(course, activeTerm, registrationNotice)).filter(Boolean),
    [activeTerm, registrationNotice],
  );
  const selectedByResolvedTerm = useMemo(() => ({
    A: resolveTermSelections(selectedByTerm, "A"),
    B: resolveTermSelections(selectedByTerm, "B"),
  }), [selectedByTerm]);
  const selectedSections = selectedByResolvedTerm[activeTerm];
  const otherTermCodes = new Set(selectedByResolvedTerm[otherTerm].map((item) => item.code));

  const filtered = useMemo(() => courses.filter((course) => {
    const keywordMatch = `${course.code} ${course.title} ${course.tools || ""}`.toLowerCase().includes(query.toLowerCase());
    const categoryMatch = category === "All" || course.category === category;
    const dayMatch = day === "All" || course.sections.some((section) => section.day === day);
    return keywordMatch && categoryMatch && dayMatch;
  }), [courses, query, category, day]);

  const selectedCourseCodes = [...new Set(selectedSections.filter((item) => item.credit > 0).map((item) => item.code))];
  const selectedCredits = selectedCourseCodes.reduce((sum, code) => sum + (data.courses.find((course) => course.code === code)?.credit || 0), 0);
  const occupiedWeekdays = new Set(selectedSections.map((item) => item.day).filter((item) => ["M", "T", "W", "R", "F"].includes(item)));
  const freeWeekdays = 5 - occupiedWeekdays.size;
  const overlapCount = selectedSections.reduce((sum, section, index) => sum + conflicts(selectedSections.slice(index + 1), section).length, 0);

  const yearlyCourses = useMemo(() => {
    const selectedCodes = new Set([...selectedByResolvedTerm.A, ...selectedByResolvedTerm.B].filter((item) => item.credit > 0).map((item) => item.code));
    return data.courses.filter((course) => selectedCodes.has(course.code));
  }, [selectedByResolvedTerm]);
  const yearly = {
    total: yearlyCourses.reduce((sum, course) => sum + course.credit, 0),
    ai: yearlyCourses.filter((course) => course.category === "AI Core").reduce((sum, course) => sum + course.credit, 0),
    business: yearlyCourses.filter((course) => course.category === "Business Core").reduce((sum, course) => sum + course.credit, 0),
    elective: yearlyCourses.filter((course) => course.category === "Elective").reduce((sum, course) => sum + course.credit, 0),
  };

  const studentSources = useMemo(() => {
    const seen = new Set();
    const collected = [];
    for (const course of data.courses) {
      for (const source of course.studentSources || []) {
        if (!source.url || seen.has(source.url)) {
          const record = collected.find((item) => item.url === source.url);
          if (record && !record.courses.includes(course.code)) record.courses.push(course.code);
          continue;
        }
        seen.add(source.url);
        collected.push({ ...source, courses: [course.code] });
      }
    }
    return collected;
  }, []);

  function toggleSection(course, section) {
    setSelectedByTerm((current) => {
      const currentTerm = current[activeTerm] || [];
      if (currentTerm.includes(section.crn)) {
        return { ...current, [activeTerm]: currentTerm.filter((crn) => crn !== section.crn) };
      }
      const siblingCrns = new Set(course.sections.filter((item) => item.credit === section.credit).map((item) => item.crn));
      const otherCrns = new Set(data.courses.find((item) => item.code === course.code)?.offerings?.[otherTerm]?.sections.map((item) => item.crn) || []);
      return {
        ...current,
        [activeTerm]: [...currentTerm.filter((crn) => !siblingCrns.has(crn)), section.crn],
        [otherTerm]: (current[otherTerm] || []).filter((crn) => !otherCrns.has(crn)),
      };
    });
  }

  function removeSection(section) {
    setSelectedByTerm((current) => ({ ...current, [activeTerm]: current[activeTerm].filter((crn) => crn !== section.crn) }));
  }

  function restoreCore() {
    setSelectedByTerm((current) => {
      const termCoreCrns = new Set(data.courses.filter((course) => course.category === "AI Core").flatMap((course) => course.offerings?.[activeTerm]?.sections.map((item) => item.crn) || []));
      const defaults = DEFAULT_SELECTIONS[activeTerm];
      const defaultCodes = new Set(resolveTermSelections({ [activeTerm]: defaults }, activeTerm).map((item) => item.code));
      const otherCoreCrns = new Set(data.courses.filter((course) => defaultCodes.has(course.code)).flatMap((course) => course.offerings?.[otherTerm]?.sections.map((item) => item.crn) || []));
      return {
        ...current,
        [activeTerm]: [...current[activeTerm].filter((crn) => !termCoreCrns.has(crn)), ...defaults],
        [otherTerm]: current[otherTerm].filter((crn) => !otherCoreCrns.has(crn)),
      };
    });
  }

  async function handleExport() {
    const success = await exportTimetableImage(selectedSections, selectedCredits, activeTerm);
    if (success) {
      setExported(true);
      window.setTimeout(() => setExported(false), 1800);
    }
  }

  async function handleYearExport() {
    const success = await exportYearPlanImage(selectedByResolvedTerm, yearly);
    if (success) {
      setYearExported(true);
      window.setTimeout(() => setYearExported(false), 1800);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top"><b>MSAIB</b><span>26{activeTerm}</span></a>
        <nav><a href="#planner">课表</a><a href="#year-progress">全年</a><a href="#courses">课程</a><a href="#feedback">评价</a><a href="#sources">资料来源</a></nav>
        <a
          className="github-star"
          href="https://github.com/dddzzz123-dz/cityu-msaib-course-board"
          target="_blank"
          rel="noreferrer"
          aria-label="前往 GitHub 仓库，欢迎 Star"
        ><span aria-hidden="true">★</span>欢迎 Star</a>
        <span className="update-chip"><span className="update-label">更新 </span>{data.meta.updated}</span>
      </header>

      <section className="intro" id="top">
        <div className="intro-title">
          <p>City University of Hong Kong</p>
          <h1>MSAIB 2026/27<br />课程与课表</h1>
        </div>
        <div className="intro-note">
          <p>收录 2026/27 Semester A 与 Semester B 在 Master Class Schedule 中找到、且 Section 限制包含 MSAIB 的课程。</p>
          <div className="intro-links">
            <a href="#courses">查看当前学期课程</a><a href="#year-progress">查看全年进度</a>
          </div>
        </div>
      </section>

      <section className="programme-strip">
        <div><b>毕业要求</b><span>{REQUIREMENTS.totalCredits} credits</span></div>
        <div><b>AI Core</b><span>{REQUIREMENTS.aiCore.credits} credits · 三门全修</span></div>
        <div><b>Business Core</b><span>{REQUIREMENTS.businessCore.credits} credits · 六选三</span></div>
        <div><b>Electives</b><span>{REQUIREMENTS.electives.credits} credits · 选四门</span></div>
      </section>

      <section className="planner-section" id="planner">
        <div className="term-navigation planner-term-navigation" aria-label="选择要排课的学期">
          <div><span>COURSE PLANNER</span><b>选择排课学期</b></div>
          <div className="term-switch">
            {TERM_ORDER.map((term) => (
              <button key={term} className={activeTerm === term ? "active" : ""} aria-pressed={activeTerm === term} onClick={() => { setActiveTerm(term); setDetail(null); }}>
                <span>SEMESTER</span><b>{term}</b><small>{activeTerm === term ? "当前课表" : "点击切换"} · {data.meta.terms[term].courseCount} 门 / {data.meta.terms[term].sectionCount} Sections</small>
              </button>
            ))}
          </div>
          <div className="term-switch-help"><b>点击选择</b><span>课表与下方课程同步切换</span></div>
        </div>
        <div className="section-heading">
          <div><span className="section-index">01</span><h2>Semester {activeTerm} 课表</h2></div>
          <div className="planner-actions">
            <button className="export-button" disabled={selectedSections.length === 0} onClick={handleExport}>{exported ? "图片已保存" : "导出本学期课表"}</button>
            <button className="year-export-button" disabled={yearly.total === 0} onClick={handleYearExport}>{yearExported ? "全年图片已保存" : "导出全年安排"}</button>
            <button className="reset-button" onClick={restoreCore}>恢复默认 AI Core</button>
            <button className="clear-button" onClick={() => setSelectedByTerm((current) => ({ ...current, [activeTerm]: [] }))}>清空本学期</button>
          </div>
        </div>
        <div className="stat-strip">
          <div><b>{selectedCourseCodes.length}</b><span>门课程</span></div>
          <div><b>{selectedCredits}</b><span>本学期学分</span></div>
          <div className={freeWeekdays >= 4 ? "good" : ""}><b>{freeWeekdays}</b><span>工作日空闲天数</span></div>
          <div className={overlapCount ? "warning" : ""}><b>{overlapCount}</b><span>时间冲突</span></div>
          <p>{freeWeekdays >= 4 ? "当前周一至周五至少有 4 个完整无课日。" : "空闲天数只按整天无课计算。"}</p>
        </div>
        <RegistrationNotice notice={registrationNotice} />
        <div className="planner-workspace">
          <aside className="planner-sidebar">
            <div className="planner-progress" id="year-progress">
              <div className="planner-progress-head">
                <div><span>FULL YEAR / 2026—27</span><b>学分合计</b></div>
                <strong>{yearly.total}<small>/{REQUIREMENTS.totalCredits}</small></strong>
              </div>
              <div className="planner-progress-list">
                {[["AI Core", yearly.ai, REQUIREMENTS.aiCore.credits], ["Business Core", yearly.business, REQUIREMENTS.businessCore.credits], ["Elective", yearly.elective, REQUIREMENTS.electives.credits]].map(([label, value, target]) => (
                  <div className="planner-progress-row" key={label}>
                    <div><b>{label}</b><span>{value} / {target}</span></div>
                    <i><span style={{ width: `${Math.min(100, (value / target) * 100)}%` }} /></i>
                  </div>
                ))}
              </div>
            </div>
            <QuickCoursePicker courses={courses} selectedSections={selectedSections} onToggleSection={toggleSection} otherTermCodes={otherTermCodes} otherTerm={otherTerm} registrationNotice={registrationNotice} termMeta={termMeta} />
          </aside>
          <Timetable selectedSections={selectedSections} onRemove={removeSection} />
        </div>
      </section>

      <section className="course-section" id="courses">
        <div className="section-heading course-title-row">
          <div><span className="section-index">02</span><h2>{termMeta.label} 课程</h2></div>
          <p>课程介绍和评价资料跨学期共用；Section、CRN、时间、教师和教室按当前学期切换。</p>
        </div>
        {data.meta.unavailable?.[activeTerm]?.map((item) => (
          <div className="term-unavailable" key={item.code}><b>{item.code}</b><span>{item.reason}</span></div>
        ))}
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

      <CommunityFeedback />

      <section className="sources-section" id="sources">
        <div className="section-heading sources-title">
          <div><span className="section-index">04</span><h2>资料来源</h2></div>
          <p>官方资料用于课程内容、学分与考核结构；小红书和BIS Navigator只作为往届学生体验记录。</p>
        </div>
        <div className="source-summary">
          <div><b>{data.courses.filter((course) => course.officialSource).length}</b><span>官方课程页面</span></div>
          <div><b>{studentSources.length + EXTRA_SOURCES.length}</b><span>学生评价来源</span></div>
          <div><b>{data.meta.terms.A.sectionCount + data.meta.terms.B.sectionCount}</b><span>A / B Sections</span></div>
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
            <h3>学生帖子与课程记录</h3>
            {EXTRA_SOURCES.map((source) => (
              <a className="xhs-source-card" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
                <span>{source.type}</span><h4>{source.title}</h4><p>{source.note}</p><Icon name="arrow" />
              </a>
            ))}
            {studentSources.map((source) => (
              <a className="xhs-source-card" href={source.url} target="_blank" rel="noreferrer" key={source.url}>
                <span>{sourcePlatform(source)} · {source.courses.join(" / ")}</span><h4>{source.title}</h4><p>{source.author} · {source.date}</p><Icon name="arrow" />
              </a>
            ))}
          </div>
        </div>
        <div className="source-note"><b>使用说明</b><p>时间、Section、CRN、教师与教室来自 Master Class Schedule；培养方案结构按 DegreeWorks 整理；最终选课和考核要求以官方选课系统、Canvas 与 Programme Office 为准。</p></div>
      </section>

      <footer><div className="brand"><b>MSAIB</b><span>26{activeTerm}</span></div><p>非 CityU 官方网站 · 资料整理页</p></footer>
      <DetailDrawer course={detail} onClose={() => setDetail(null)} termMeta={termMeta} />
    </main>
  );
}
