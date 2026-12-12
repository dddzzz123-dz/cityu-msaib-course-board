import fs from "node:fs/promises";

const currentPath = new URL("../src/data/courses.json", import.meta.url);
const semBPath = new URL("../../data/cityu_msaib_sem_b_parsed.json", import.meta.url);
const current = JSON.parse(await fs.readFile(currentPath, "utf8"));
const semBRows = JSON.parse(await fs.readFile(semBPath, "utf8"));
const buildDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Hong_Kong",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const OFFICIAL_SOURCES = {
  IS5113: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5113.htm",
  IS5542: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5542.htm",
  AC6761: "https://www.cityu.edu.hk/catalogue/pg/202627/course/AC6761.htm",
  EF5560: "https://www.cityu.edu.hk/catalogue/pg/202627/course/EF5560.htm",
  MS5215: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MS5215.pdf",
  IS5312: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5312.htm",
  IS5411: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5411.htm",
  IS5413: "https://www.cityu.edu.hk/pg/202627/course/IS5413.pdf",
  IS5540: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5540.htm",
  IS5740: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5740.pdf",
  IS5940: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS5940.htm",
  IS6335: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6335.htm",
  IS6400: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6400.htm",
  IS6912: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6912.htm",
  IS6423: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6423.htm",
  IS6620: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6620.htm",
  IS6640: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6640.htm",
  IS6941: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6941.htm",
  MGT6310: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MGT6310.htm",
  MKT6614: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MKT6614.htm",
  MS6219: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MS6219.htm",
};

const CATEGORY = {
  IS5113: "AI Core", IS5542: "AI Core", IS6423: "AI Core",
  EF5560: "Business Core", AC6761: "Business Core", MKT6614: "Business Core",
  MGT6310: "Business Core", MS5215: "Business Core", MS6219: "Business Core",
};
const courseCategory = (code) => CATEGORY[code] || "Elective";

const sharedReview = {
  title: "is选修课选课分享",
  author: "靖靖唧_",
  date: "2026-07-14",
  url: "https://www.xiaohongshu.com/explore/6a55f2b9000000002100bacd",
  summary: "作者以文转码、零基础视角比较多门 IS 选修课，记录了课程工具、实用性和学习体验。",
  caveat: "跨 Semester A / B 的个人体验；不同教师和学期的考核可能变化。",
};

const latestAibGraduateReviews = {
  IS5540: {
    publicReview: "不同记录对课程体验的描述有差异。一篇提到周期性随堂测试、贯穿学期的小组项目、展示及问答，期末虽为开卷仍可能时间紧；新帖作者来自市场营销背景，认为课程不依赖复杂代码，重点是项目规划、质量、风险和落地，内容较容易理解且具有实用性。",
    confidence: "官方高；多篇学生记录",
    source: {
      title: "🇭🇰CityU AIB 1年硕毕业课程复盘",
      author: "杰瑞森",
      date: "2026-08-19",
      url: "https://www.xiaohongshu.com/explore/6a8520df0000000027023ce7",
      summary: "作者以市场营销、零编程背景回顾，认为课程不堆复杂代码和算法，侧重AI商业项目的规划、质量控制、风险规避与落地执行；个人感受是容易理解、期末压力较小，内容可用于校园项目和工作。",
      caveat: "单一毕业生的个人回顾，未说明具体教师、修读学期和考核结构；难度与压力感受可能因背景和班次而异。",
    },
  },
  IS6423: {
    publicReview: "新收录的AIB毕业生回顾称，课程对零编程、商科背景较友好，重点不是底层算法，而是把AI工具用于营销、用户运营和商业决策等场景；作者将其视为AI与编程入门，并认为内容具有实用性。",
    confidence: "官方开课信息已核对；单篇AIB毕业生记录",
    source: {
      title: "🇭🇰CityU AIB 1年硕毕业课程复盘",
      author: "杰瑞森",
      date: "2026-08-19",
      url: "https://www.xiaohongshu.com/explore/6a8520df0000000027023ce7",
      summary: "作者以市场营销、零编程背景回顾，认为课程适合作为AI和编程入门，重点是把AI工具与商业思维结合，并用于营销、用户运营和商业决策等场景。",
      caveat: "单一毕业生的个人回顾，未说明具体教师、修读学期、代码深度和考核结构；实际体验以本学期教学安排为准。",
    },
  },
};

const extra = {
  IS6423: {
    title: "Artificial Intelligence for Business Applications",
    content: "面向商业应用的人工智能方法与案例，涵盖模型选择、业务问题分析、实践练习与决策支持。",
    tools: "AI / Machine Learning；商业案例；实践练习",
    assessment: "官方参考结构：持续评估 50% + 2 小时期末考试 50%；课程作业和考试均设最低通过要求。",
    exam: "有，2 小时",
    cheatsheet: "本学期资料尚未确认；不要默认可以携带 cheatsheet。",
    workload: "中高：理论、案例和实践并重。",
    publicReview: "暂未找到相关帖子。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6423.htm",
    studentSources: [],
  },
  IS6620: {
    title: "Large Language Model with Prompt Engineering for Business",
    content: "大语言模型、提示工程、检索与智能体在商业场景中的设计和应用。",
    tools: "LLM；Prompt Engineering；RAG；Agent",
    assessment: "以本学期 Canvas 为准；课程偏实践，通常包含练习与项目。",
    exam: "待本学期确认",
    cheatsheet: "待本学期确认",
    workload: "中高：实操和项目较多。",
    publicReview: "原帖作者认为课程前沿、实操较多，期末项目需要自行搭建智能体；适合想接触 LLM 应用的学生。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6620.htm",
    studentSources: [sharedReview],
  },
  IS6640: {
    title: "Information Systems Planning and Strategy",
    content: "信息系统规划、数字化战略、组织与技术匹配，以及企业层面的 IT 决策。",
    tools: "战略分析；案例研究；IS Planning",
    assessment: "以本学期 Canvas 为准。",
    exam: "待本学期确认",
    cheatsheet: "待本学期确认",
    workload: "中等：阅读、案例与小组讨论为主。",
    publicReview: "暂未找到相关帖子。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6640.htm",
    studentSources: [],
  },
  IS6941: {
    title: "Machine Learning and Social Media Analytics",
    content: "机器学习与社交媒体数据分析，面向文本、网络和商业洞察等应用。",
    tools: "Machine Learning；Social Media Analytics；数据分析",
    assessment: "以本学期 Canvas 为准。",
    exam: "待本学期确认",
    cheatsheet: "待本学期确认",
    workload: "中高：需要理解模型并完成分析实践。",
    publicReview: "原帖作者认为课程讲解深入浅出，对跨学科学生友好，也肯定了课程的实用性。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/IS6941.htm",
    studentSources: [sharedReview],
  },
  MGT6310: {
    title: "People Analytics",
    content: "使用数据与分析方法理解人才、团队和组织问题，为人力资源决策提供支持。",
    tools: "People Analytics；组织数据；决策分析",
    assessment: "以本学期 Canvas 为准。",
    exam: "待本学期确认",
    cheatsheet: "待本学期确认",
    workload: "待更多课程反馈。",
    publicReview: "暂未找到相关帖子。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MGT6310.htm",
    studentSources: [],
  },
  MKT6614: {
    title: "Advanced Marketing Analytics",
    content: "营销数据、客户细分、定价、广告投放与预测分析，用数据支持营销策略。",
    tools: "Regression；Segmentation；Marketing Analytics",
    assessment: "官方参考结构为持续评估 100%；具体项目与作业以本学期 Canvas 为准。",
    exam: "无传统期末（以本学期 Canvas 为准）",
    cheatsheet: "无传统期末时不适用。",
    workload: "中等至中高：实践和分析任务为主。",
    publicReview: "暂未找到相关帖子。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MKT6614.htm",
    studentSources: [],
  },
  MS6219: {
    title: "Predictive Modeling and Forecasting for Business",
    content: "商业预测、时间序列、回归预测、平滑方法与 ARIMA 等模型。",
    tools: "Forecasting；Time Series；Regression；ARIMA",
    assessment: "官方参考结构：持续评估 50% + 3 小时期末考试 50%。",
    exam: "有，3 小时",
    cheatsheet: "往届反馈提及可携一张 cheatsheet；必须以本学期规则为准。",
    workload: "中高：数学、统计与模型理解要求较高。",
    publicReview: "暂未找到可直接链接的相关帖子。",
    officialSource: "https://www.cityu.edu.hk/catalogue/pg/202627/course/MS6219.htm",
    studentSources: [],
  },
};

const requirementOverride = {
  IS6423: { prerequisites: "Nil", precursors: "IS6400 Business Data Analytics" },
  MKT6614: { prerequisites: "MKT5610 Marketing Strategy and Planning", precursors: "MKT5612 Applied Marketing Research" },
  MS6219: { prerequisites: "MS5218 Applied Linear Statistical Models", precursors: "Nil" },
};

function stripPrivateLinks(section) {
  const { sourceUrl: _sourceUrl, ...rest } = section;
  return rest;
}

function groupSections(rows) {
  const byCrn = new Map();
  for (const row of rows) {
    const crn = String(row.CRN || "");
    const currentRow = byCrn.get(crn);
    const roomLabel = [row.Building, row.Room].filter(Boolean).join(" ");
    if (currentRow) {
      if (currentRow.day === row.Day && currentRow.time === row.Time && roomLabel) {
        const rooms = new Set(String(currentRow.location || "").split(" / ").filter(Boolean));
        rooms.add(roomLabel);
        currentRow.location = [...rooms].join(" / ");
        currentRow.building = "";
        currentRow.room = currentRow.location;
      }
      continue;
    }
    byCrn.set(crn, {
      crn,
      section: String(row.Section || ""),
      credit: Number(row.Credit || 0),
      campus: row.Campus || "",
      web: row.WEB || "",
      level: row.Level || "",
      available: Number(row.Available) || row.Available || 0,
      capacity: Number(row.Capacity) || row.Capacity || 0,
      waitlistAvailable: Number(row["Waitlist Available"]) || row["Waitlist Available"] || "",
      meetingDate: row["Meeting Date"] || "",
      day: row.Day || null,
      time: row.Time || null,
      building: row.Building || "",
      room: row.Room || "",
      location: roomLabel,
      instructor: row.Instructor || "TBA",
      medium: row["Medium of Instruction"] || "English",
      restrictions: row["Restrictions / Notes"] || "",
      asOf: row["As Of"] || "",
    });
  }
  return [...byCrn.values()];
}

const semBEligible = semBRows.filter((row) => /\bMSAIB\b/i.test(row["Restrictions / Notes"] || ""));
const normalizeAsOf = (value) => {
  const match = String(value || "").replace(/\s+/g, " ").match(/^([A-Za-z]+) (\d{1,2}), (\d{4}) (\d{2}:\d{2})/);
  if (!match) return String(value || "");
  const months = { January: "01", February: "02", March: "03", April: "04", May: "05", June: "06", July: "07", August: "08", September: "09", October: "10", November: "11", December: "12" };
  return `${match[3]}-${months[match[1]]}-${match[2].padStart(2, "0")} ${match[4]}`;
};
const semBAvailabilityAsOf = normalizeAsOf(semBEligible[0]?.["As Of"]);
const semBByCode = new Map();
for (const row of semBEligible) {
  const code = row["Course Code"];
  if (!semBByCode.has(code)) semBByCode.set(code, []);
  semBByCode.get(code).push(row);
}

const semAByCode = new Map(current.courses.map((course) => [course.code, course]));
const allCodes = [...new Set([...semAByCode.keys(), ...semBByCode.keys()])];
const mergeStudentSources = (sources, extraSource) => {
  const byUrl = new Map((sources || []).map((source) => [source.url, source]));
  if (extraSource?.url) byUrl.set(extraSource.url, extraSource);
  return [...byUrl.values()];
};
const courses = allCodes.map((code) => {
  const old = semAByCode.get(code);
  const sampleB = semBByCode.get(code)?.[0];
  const info = old || extra[code] || {};
  const oldASections = old?.offerings?.A?.sections || old?.sections;
  const latestReview = latestAibGraduateReviews[code];
  const combinedRequirement = sampleB?.["Prerequisites / Precursors"] || old?.prerequisites || oldASections?.[0]?.prerequisites || "Nil";
  const requirement = requirementOverride[code] || { prerequisites: combinedRequirement, precursors: "Nil" };
  const base = {
    code,
    title: info.title || sampleB?.["Course Title"] || code,
    category: courseCategory(code),
    credit: Number(info.credit || sampleB?.Credit || 3),
    medium: info.medium || sampleB?.["Medium of Instruction"] || "English",
    content: info.content || "课程内容以官方课程目录和本学期 Canvas 为准。",
    tools: info.tools || "待补充",
    assessment: info.assessment || "以本学期 Canvas 为准。",
    exam: info.exam || "待本学期确认",
    cheatsheet: info.cheatsheet || "待本学期确认",
    workload: info.workload || "待更多课程反馈。",
    publicReview: latestReview?.publicReview || info.publicReview || "暂未找到相关帖子。",
    confidence: latestReview?.confidence || info.confidence || "官方开课信息已核对；公开评价待补充",
    officialSource: OFFICIAL_SOURCES[code] || info.officialSource || "",
    publicSource: info.publicSource || null,
    importantNote: info.importantNote || "课程安排与考核可能调整，以本学期 Canvas 为准。",
    studentSources: mergeStudentSources(info.studentSources, latestReview?.source),
    prerequisites: requirement.prerequisites,
    precursors: requirement.precursors,
    exclusiveCourse: sampleB?.["Exclusive Course"] || old?.exclusiveCourse || oldASections?.[0]?.exclusiveCourse || "Nil",
    offerings: {},
  };
  if (oldASections) {
    base.offerings.A = {
      label: "Semester A 2026/27",
      sections: oldASections.map(stripPrivateLinks),
      restrictions: old.offerings?.A?.restrictions || old.restrictions || oldASections[0]?.restrictions || "",
      source: "AIMS Master Class Schedule",
    };
  }
  if (semBByCode.has(code)) {
    base.offerings.B = {
      label: "Semester B 2026/27",
      sections: groupSections(semBByCode.get(code)),
      restrictions: semBByCode.get(code)[0]["Restrictions / Notes"] || "",
      source: "AIMS Master Class Schedule",
    };
  }
  return base;
});

const termStats = (term) => {
  const offered = courses.filter((course) => course.offerings[term]);
  return {
    courseCount: offered.length,
    sectionCount: offered.reduce((sum, course) => sum + course.offerings[term].sections.length, 0),
  };
};

const payload = {
  meta: {
    programme: "MSc Artificial Intelligence in Business",
    academicYear: "2026/27",
    updated: buildDate,
    terms: {
      A: {
        id: "A", label: "Semester A", fullLabel: "Semester A 2026/27", code: "202609", ...termStats("A"),
        availabilityAsOf: current.meta.terms?.A?.availabilityAsOf || "",
        availabilityTimeZone: "香港时间",
      },
      B: {
        id: "B", label: "Semester B", fullLabel: "Semester B 2026/27", code: "202702", ...termStats("B"),
        availabilityAsOf: semBAvailabilityAsOf,
        availabilityTimeZone: "香港时间",
      },
    },
    requirements: {
      totalCredits: 30,
      aiCore: { credits: 9, courses: ["IS5113", "IS5542", "IS6423"] },
      businessCore: { credits: 9, courses: ["EF5560", "AC6761", "MKT6614", "MGT6310", "MS5215", "MS6219"] },
      electives: { credits: 12 },
    },
    defaultSelections: { A: ["14029", "15313"], B: ["13421"] },
    unavailable: {},
    inspiration: current.meta.inspiration || [],
  },
  courses,
};

await fs.writeFile(currentPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
console.log(`Wrote ${courses.length} courses. A: ${payload.meta.terms.A.courseCount}/${payload.meta.terms.A.sectionCount}; B: ${payload.meta.terms.B.courseCount}/${payload.meta.terms.B.sectionCount}`);
