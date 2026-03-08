import { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ComposedChart, Area
} from "recharts";
import { createClient } from "@supabase/supabase-js";

// ─── SUPABASE CONFIG ──────────────────────────────────────────────────────
// 填入你的 Supabase 项目信息（见 README 获取方式）
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = (SUPABASE_URL && SUPABASE_ANON_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

// ── 存储层：优先 Supabase，降级到 localStorage ──
async function dbGet(key) {
  if (supabase) {
    const { data } = await supabase.from("job_tracker_data").select("value").eq("key", key).single();
    return data ? JSON.parse(data.value) : null;
  }
  const r = localStorage.getItem(key);
  return r ? JSON.parse(r) : null;
}
async function dbSet(key, value) {
  const str = JSON.stringify(value);
  if (supabase) {
    await supabase.from("job_tracker_data").upsert({ key, value: str });
  }
  try { localStorage.setItem(key, str); } catch {}
}

const TODAY = new Date().toISOString().split("T")[0];
const fmtDate = (d) => { try { return new Date(d+"T00:00:00").toLocaleDateString("zh-CN",{month:"short",day:"numeric"}); } catch{return d;} };
const fmtDateFull = (d) => { try { return new Date(d+"T00:00:00").toLocaleDateString("zh-CN",{year:"numeric",month:"long",day:"numeric"}); } catch{return d;} };
function genId(pre="id") { return `${pre}_${Date.now()}_${Math.random().toString(36).slice(2,6)}`; }

// ─── SEED DATA (from PDF) ─────────────────────────────────────────────────
const SEED_POOL = {
  personalInfo: { name:"李颖敏", phone:"182-7189-4672", email:"18271894672@163.com", city:"北京", wechat:"" },
  summary: "具备3年字节跳动内容安全及创作者体验运营经验，深度参与机审产品迭代、举报链路优化与审核效率提升，驱动QoE/QoS指标持续改善。具备从用户调研、需求转化到产品落地的全链路运营能力，数据驱动，善于跨团队协作推进复杂治理专项。",
  experiences: [
    {
      id: "exp_bd_creator",
      company: "字节跳动",
      location: "北京",
      role: "抖音体验与服务 — 创作者体验 · 服务体验运营",
      period: "2023.10 – 2024.11",
      desc: "负责抖音创作者体验与服务侧产品运营，聚焦举报链路优化、审核效率提升及用户满意度改善，深度协作客服、产品、安全等多个团队推动系统性治理提效。",
      bullets: [
        { id:"b_cr_1", text:"用户调研及需求转化：参与近10位百万/千万粉创作者深度访谈，协同客服团队开展2次热线及IM调研（覆盖400+人），完成3次审核及客服侧满意度调研；基于调研结果输出产品优化方案并推动落地，提升规则执行与举报链路匹配度" },
        { id:"b_cr_2", text:"问题信号整合与链路优化：扩大问题信号来源并接入举报热线数据，实现反馈数据与安全专线VOC打通；围绕侵权与误判场景优化举报链路及处理路径，推动客服热线重复反馈占比由13.94%降至10.98%（-2.96pp），提升问题前端识别与分流效率" },
        { id:"b_cr_3", text:"治理效率提升与策略迭代：优化产品分流指引及不同内容体裁下的举报入口，减少风险漏放3600+条/日，客服侧进线量下降60%；推动审核模板升级与队列合并、更新审核模式及标签策略，审核AHT提升14%，节省5.4名审核员HC，显著提升平台治理效率" },
      ],
    },
    {
      id: "exp_bd_ppo",
      company: "字节跳动",
      location: "北京",
      role: "Data-TnS-PPO · 机审用户产品运营",
      period: "2022.06 – 2023.10",
      desc: "负责内容安全机审产品的用户侧运营，涵盖策略验证、需求管理、功能发布及QoE/QoS指标监控，推动机审产品稳定迭代与用户体验持续优化。",
      bullets: [
        { id:"b_pp_1", text:"策略验证与MVP机制搭建：参与机审策略及功能发布流程管理，建立上线前验证清单与试用反馈机制，完成配置校验与逻辑走查，提前识别潜在风险并推动修正，保障版本平稳发布" },
        { id:"b_pp_2", text:"需求管理与功能发布：建立机审产品双周迭代SOP，管理并跟进70+需求排期，沉淀P0优化项10项；负责功能上线说明撰写及发布，触达率85%+；推进平台操作手册体系建设，提升用户对新功能的理解与使用效率，完成目标用户首期规模化接入" },
        { id:"b_pp_3", text:"QoE/QoS指标监控与效率优化：开展双月/季度满意度调研及深度访谈5次（覆盖近300人），累计跟进用户问题近1k条，提升一线问题自处理能力，整体解决率达98%；通过优化流转规则与处理SOP，人工转接率下降15%，并同步降低问题升级至研发侧的比例，提升平台整体处理效率与运行稳定性" },
      ],
    },
    {
      id: "exp_baidu",
      company: "百度",
      location: "北京",
      role: "电商商业业务部 · 数字人直播产品运营",
      period: "2024.12 – 2025.02",
      desc: "负责百度慧播星平台数字人直播产品的脚本内容运营与AI功能优化，深度参与prompt训练与产品方案闭环，主导商家调研并推动直播脚本生成效率与营收转化提升。",
      bullets: [
        { id:"b_bd_1", text:"AI脚本功能产品优化：主导段落式脚本内容生成需求，梳理生成质量/语气/互动痛点；基于文心大模型进行文本生成与润色优化，提升脚本促单流畅度与情感表达；收益验证后生成效率提升35%，互动率提升18%" },
        { id:"b_bd_2", text:"v3科学风脚本建设：参与数字人直播脚本科学科普场景prompt训练，系统梳理模板结构、关键词策略与负样本规律，优化输出文本的准确性、可信度与风格一致性" },
        { id:"b_bd_3", text:"用户调研与产品方案闭环：针对电商头部行业商家开展深度调研（实地+线上访谈共计9位），挖掘脚本创作、直播场景适配、营收链路转化等核心问题；完成调研报告，产出针对性脚本优化方案，提升商家直播间整体变现效率与内容粘性" },
      ],
    },
  ],
  education: [
    { id:"edu_1", school:"华中师范大学", degree:"管理学硕士", major:"管理学", period:"2019.09 – 2022.06", city:"湖北，武汉", notes:"绩点前5% | 一等学业奖学金 | 全国大学生市场调查分析大赛二等奖" },
    { id:"edu_2", school:"湖北大学", degree:"历史学学士", major:"历史学", period:"2015.09 – 2019.06", city:"湖北，武汉", notes:"绩点前3% | 二等学业奖学金 | 湖北省大学生创新创业大赛一等奖" },
  ],
  projects: [
    {
      id:"proj_v3",
      name:"v3科学风脚本prompt训练与迭代",
      affiliation:"百度电商商业业务部 / 慧播星平台",
      period:"2024.12 – 2025.02",
      bullets:[
        { id:"proj_v3_b1", text:"背景与目标：慧播星平台科学科普类直播脚本生成质量不稳定，缺乏专业领域可信度。专项训练计划优化prompt工程，提升文本内容准确性与叙事吸引力，服务于大健康等头部电商客户" },
        { id:"proj_v3_b2", text:"主要动作：主导prompt模板设计与负样本标注，参与3轮模型迭代与输出调优；结合用户反馈与数据分析，强化文本生成逻辑，支持科学内容向B端商家营收转化倾斜" },
        { id:"proj_v3_b3", text:"收益：模型输出可信度提升25%，脚本生成效率提高30%，商家直播间互动率平均增长10%" },
      ],
    },
  ],
  skills: [
    { id:"sk_1", category:"产品运营", items:["内容安全产品运营","用户体验运营","需求管理与迭代","SOP体系建设","QoE/QoS指标监控","满意度调研设计"] },
    { id:"sk_2", category:"内容治理", items:["UGC平台治理","举报链路优化","机审策略验证","创作者体验运营","审核效率提升"] },
    { id:"sk_3", category:"AI & 数据", items:["Prompt工程","大模型应用运营","数据分析（基础SQL）","A/B测试","用户深度访谈"] },
    { id:"sk_4", category:"工具", items:["JIRA / Confluence","飞书","Excel / 数据看板","Figma（需求评审）"] },
  ],
};

const SEED_RESUMES = [
  {
    id:"rv_general", name:"产品运营通用版", targetRole:"产品运营 / 用户体验运营",
    status:"active", createdAt:TODAY, color:"#6B9B72",
    notes:"适合快手、B站、小红书、美团等平台产品运营岗，强调需求管理、调研转化、指标驱动",
    selectedBullets:{ exp_bd_creator:["b_cr_1","b_cr_2","b_cr_3"], exp_bd_ppo:["b_pp_1","b_pp_2","b_pp_3"], exp_baidu:["b_bd_1","b_bd_3"] },
    customizedBullets:{}, includeSummary:true, includeProjects:false, includeEducation:true, customSummary:"",
  },
  {
    id:"rv_content_safety", name:"内容安全专项版", targetRole:"内容安全运营 / 平台治理",
    status:"active", createdAt:TODAY, color:"#9B6B42",
    notes:"重点突出举报链路、机审产品、治理效率，适合快手安全、B站内容合规、网易/腾讯内容安全岗",
    selectedBullets:{ exp_bd_creator:["b_cr_1","b_cr_2","b_cr_3"], exp_bd_ppo:["b_pp_1","b_pp_2","b_pp_3"], exp_baidu:[] },
    customizedBullets:{}, includeSummary:true, includeProjects:false, includeEducation:true,
    customSummary:"具备3年字节跳动内容安全与平台治理全链路运营经验，深度参与机审产品从策略验证到效果监控的完整周期，主导举报链路优化实现客服进线量下降60%，审核AHT提升14%，节省5.4名HC。",
  },
];

const TARGET_COS = [
  { name:"快手",         tier:"A", reason:"短视频/创作者生态，直接对口字节创作者运营+内容安全经验", role:"产品运营 / 创作者运营 / 内容安全" },
  { name:"小红书",       tier:"A", reason:"社区+内容安全，UGC治理背景高度匹配，创作者运营经验加分", role:"产品运营 / 社区运营 / 内容安全" },
  { name:"哔哩哔哩",     tier:"A", reason:"UP主运营、举报产品，与抖音举报人审、机审产品经验精准对口", role:"产品运营 / 内容安全 / 创作者运营" },
  { name:"美团",         tier:"A", reason:"TO C平台运营，体量大薪资高，用户体验运营背景对口", role:"产品运营 / 用户体验" },
  { name:"字节（回流）", tier:"A", reason:"离职满1年后可直投；也可通过内推绕过规则", role:"产品运营 / 用户体验" },
  { name:"京东",         tier:"B", reason:"内容电商/直播运营，百度电商脚本运营经验加分", role:"直播运营 / 产品运营" },
  { name:"腾讯（北京）", tier:"B", reason:"视频号/内容生态，运营岗对口，内推成功率高", role:"产品运营 / 内容安全" },
  { name:"爱奇艺",       tier:"B", reason:"内容运营/创作者中台，北京总部，与字节内容安全经验互补", role:"产品运营 / 内容安全" },
  { name:"得物",         tier:"B", reason:"UGC社区运营，内容安全产品，用户体验运营岗", role:"产品运营 / 内容安全" },
  { name:"网易",         tier:"B", reason:"游戏/云音乐内容运营，北京有岗，内容安全背景有优势", role:"内容安全 / 产品运营" },
  { name:"滴滴",         tier:"C", reason:"平台运营，产品运营通用，体量大竞争激烈", role:"产品运营" },
  { name:"理想汽车",     tier:"C", reason:"用户社区运营，新能源赛道，用户体验运营对口", role:"用户运营 / 产品运营" },
  { name:"货拉拉",       tier:"C", reason:"运营岗缺口大，薪资到位", role:"产品运营" },
  { name:"BOSS直聘",     tier:"C", reason:"HR产品侧运营，内容安全+产品运营背景有辨识度", role:"产品运营" },
  { name:"猫眼/大麦",   tier:"C", reason:"内容/票务平台运营，用户体验运营背景对口", role:"产品运营" },
];

const JOB_STATUSES = ["已投递","已读","电话沟通","面试邀约","面试中","终面","已offer","已拒","已放弃"];
const STATUS_COLOR = {"已投递":"#A8A49C","已读":"#6B9B72","电话沟通":"#6B9B72","面试邀约":"#B8972A","面试中":"#B8972A","终面":"#9B6B42","已offer":"#3D6B42","已拒":"#C4614A","已放弃":"#C8C3BA"};
const PLATFORMS = ["BOSS直聘","猎聘","领英","智联招聘","拉勾","内推","其他"];
const RESUME_COLORS = ["#6B9B72","#9B6B42","#6B7B9B","#9B8B6B","#7B6B9B","#C4614A","#B8972A"];

const SEED_PHRASES = [
  { id:"ph_1", category:"离职原因（百度试用期）", title:"标准话术", content:"「入职时沟通的工作内容与实际分工差异较大，试用期主动选择离开，认为对彼此都负责。整段时间我主导完成了v3科学风脚本的prompt训练项目，完整交付后离开的。」" },
  { id:"ph_2", category:"Gap期解释", title:"两件事版本", content:"「这段时间我做了两件事：一是做求职辅导的自由职业，帮助多位求职者成功拿到offer，深化了对招聘市场和求职策略的理解；二是系统备考雅思，目标7分。两件事都按计划推进，现在准备好重回职场了。」" },
  { id:"ph_3", category:"Gap期解释", title:"积极定性版", content:"「离开字节后我给自己设置了一个主动的gap期，做了两件事：独立开展求职辅导，以及备考雅思。在辅导过程中我接触了大量的互联网岗位JD和招聘趋势，反而让我对自己的核心竞争力有了更清晰的认知。」" },
  { id:"ph_4", category:"期望薪资", title:"不锚定版（推荐）", content:"「我期望在20k左右，但我更看重综合package和成长空间，这个数字不是硬门槛——如果平台和团队都符合预期，我们可以具体聊。」" },
  { id:"ph_5", category:"期望薪资", title:"被逼说数字版", content:"「结合之前的水平和市场行情，我期望在20–25k区间，也会综合看平台、年终和晋升通道，不会只看base。」" },
  { id:"ph_6", category:"自我介绍（1分钟）", title:"简洁版", content:"「我叫李颖敏，在字节跳动做了2.5年的内容安全和用户体验运营，主要负责机审产品的运营支撑和抖音创作者体验这边的链路优化工作，有比较完整的从用户调研、需求转化到上线跟进的经验。期间做过几个有代表性的项目：一个是举报链路优化，客服进线量降了60%；另一个是机审需求管理，一人跟进70+需求排期。之后在百度短暂做了数字人直播的脚本产品运营，主导了prompt训练项目，效率提升35%。目前在主动求职，希望找到平台型产品运营或内容安全相关的岗位。」" },
  { id:"ph_7", category:"已读不回的主动跟进", title:"BOSS直聘", content:"「您好，我对贵司XX岗位非常感兴趣，已投递简历，期待与您进一步沟通～」" },
  { id:"ph_8", category:"谈薪策略", title:"备忘", content:"先拿offer再谈薪。被问期望薪资时永远不第一个报数，可回复「综合考虑package，您这边的预算范围是？」。如果对方一定要你先说，可以给区间不给点：20–25k。" },
  { id:"ph_9", category:"为何离开字节", title:"正向版", content:"「在字节做了2.5年，从机审产品运营到创作者体验，收获了很完整的内容安全和用户体验运营经验，也在几个大项目上取得了比较好的数据结果。离开是因为想换个平台，换一个视角来继续做这个方向，同时也想在更偏业务的产品运营岗位上有更多发展空间。」" },
];

// ─── CSS ─────────────────────────────────────────────────────────────────
const css = `
@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;1,400&family=IBM+Plex+Mono:wght@300;400;500&display=swap');
:root{
  --bg:#F2EDE4;--sf:#F8F4EE;--sf2:#FFFFFF;--bd:#DDD7CC;--bd2:#EDE8E0;
  --sg:#6B9B72;--sgl:#9DC4A1;--sgd:#3D6B42;
  --ea:#9B6B42;--eal:#C49B72;--rd:#C4614A;--gd:#B8972A;
  --ch:#252520;--md:#6B6860;--st:#A8A49C;--bdd:#C8C3BA;
  --phbg:#EBF3EC;--nav:#1E2D20;
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{background:var(--bg);font-family:'IBM Plex Mono','Noto Serif SC',monospace;color:var(--ch);min-height:100vh;font-size:13px;}
.app{max-width:1020px;margin:0 auto;padding:0 16px 100px;}

.header{padding:24px 0 0;margin-bottom:18px;}
.hrow{display:flex;align-items:flex-start;justify-content:space-between;padding-bottom:12px;border-bottom:2px solid var(--nav);}
.logo{font-family:'Lora',serif;font-size:23px;font-weight:500;color:var(--nav);letter-spacing:-0.5px;line-height:1;}
.logo em{font-style:italic;color:var(--ea);}
.logo-sub{font-size:10px;color:var(--st);font-family:'IBM Plex Mono',monospace;margin-top:4px;letter-spacing:.8px;text-transform:uppercase;}
.dinf{text-align:right;}
.dbig{font-family:'Lora',serif;font-size:16px;color:var(--ch);}
.dsub{font-size:10px;color:var(--st);letter-spacing:.5px;margin-top:2px;}
.nav{display:flex;gap:4px;margin-top:12px;flex-wrap:wrap;}
.nbtn{padding:6px 16px;font-size:10px;letter-spacing:.8px;text-transform:uppercase;font-family:'IBM Plex Mono',monospace;border:1px solid var(--bd);background:transparent;color:var(--st);border-radius:20px;cursor:pointer;transition:all .18s;white-space:nowrap;}
.nbtn:hover{border-color:var(--sgl);color:var(--sgd);background:var(--phbg);}
.nbtn.active{background:var(--nav);border-color:var(--nav);color:white;}

.card{background:var(--sf);border:1px solid var(--bd);border-radius:12px;padding:18px 20px;margin-bottom:14px;}
.ct{font-family:'Lora',serif;font-size:15px;color:var(--sgd);margin-bottom:14px;display:flex;align-items:center;gap:7px;flex-wrap:wrap;}
.ct .ico{font-size:16px;}
.csub{font-size:10px;color:var(--st);letter-spacing:.5px;margin-left:auto;}
.seh{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;}
.set{font-family:'Lora',serif;font-size:18px;color:var(--ch);}
.two-col{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
@media(max-width:640px){.two-col{grid-template-columns:1fr;}}

.btn{padding:8px 16px;border-radius:8px;font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.4px;cursor:pointer;border:none;transition:all .18s;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;}
.bprim{background:var(--sgd);color:white;}
.bprim:hover{background:var(--sg);}
.bprim:disabled{background:var(--bdd);cursor:default;}
.bearth{background:var(--ea);color:white;}
.bearth:hover{background:var(--eal);}
.boutl{background:transparent;border:1px solid var(--bd);color:var(--md);}
.boutl:hover{border-color:var(--sgl);color:var(--sgd);}
.bdang{background:transparent;border:1px solid var(--rd);color:var(--rd);}
.bdang:hover{background:#FBF0EE;}
.bsm{padding:5px 11px;font-size:10px;}
.bghst{background:transparent;border:none;color:var(--st);font-size:11px;cursor:pointer;padding:3px 8px;border-radius:6px;font-family:'IBM Plex Mono',monospace;}
.bghst:hover{background:var(--bd2);color:var(--ch);}
.btn-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}

.fl{display:flex;flex-direction:column;margin-bottom:11px;}
.fl label{font-size:9px;letter-spacing:1.2px;text-transform:uppercase;color:var(--st);margin-bottom:4px;}
input[type="text"],select,textarea{width:100%;background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:8px 12px;font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--ch);outline:none;transition:border-color .15s;}
textarea{resize:vertical;}
input[type="text"]:focus,select:focus,textarea:focus{border-color:var(--sg);background:var(--sf2);}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
@media(max-width:520px){.form-grid{grid-template-columns:1fr;}}
.form-section{background:var(--phbg);border:1px solid var(--sgl);border-radius:10px;padding:14px 16px;margin-bottom:12px;}
.form-section-title{font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--sgd);margin-bottom:11px;font-weight:500;}

.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:10px;margin-bottom:14px;}
.stat-box{background:var(--sf2);border:1px solid var(--bd);border-radius:10px;padding:14px 12px;text-align:center;}
.stat-v{font-family:'Lora',serif;font-size:28px;color:var(--sgd);line-height:1;}
.stat-l{font-size:9px;letter-spacing:.8px;text-transform:uppercase;color:var(--st);margin-top:4px;}
.prog-bar{height:6px;background:var(--bd);border-radius:3px;overflow:hidden;}
.prog-fill{height:100%;border-radius:3px;transition:width .6s ease;}
.cwrap{height:190px;}
.cwrap-lg{height:220px;}

/* Pool — flat always-visible cards */
.pool-section-header{display:flex;align-items:center;justify-content:space-between;margin:20px 0 10px;flex-wrap:wrap;gap:8px;}
.pool-section-label{font-family:'Lora',serif;font-size:14px;color:var(--ch);display:flex;align-items:center;gap:8px;}
.pool-section-label .sec-num{font-size:10px;background:var(--nav);color:white;border-radius:20px;padding:2px 9px;font-family:'IBM Plex Mono',monospace;letter-spacing:.5px;}
.pool-exp{border:1px solid var(--bd);border-radius:12px;margin-bottom:14px;background:var(--sf2);overflow:hidden;}
.pool-exp-hd{display:flex;align-items:flex-start;gap:12px;padding:14px 18px 0;background:var(--sf2);}
.exp-num-badge{background:var(--sgd);color:white;font-size:10px;font-family:'IBM Plex Mono',monospace;border-radius:6px;padding:2px 8px;flex-shrink:0;margin-top:2px;letter-spacing:.3px;}
.pool-exp-co{font-family:'Lora',serif;font-size:14px;color:var(--ch);font-weight:500;}
.pool-exp-role{font-size:11px;color:var(--md);margin-top:2px;}
.pool-exp-meta{display:flex;align-items:center;gap:8px;margin-left:auto;flex-shrink:0;}
.pool-exp-period{font-size:10px;color:var(--st);white-space:nowrap;}
.pool-exp-body{padding:12px 18px 16px;}

/* Project cards — distinct warm amber style */
.pool-proj{border:1px solid #D4A850;border-radius:12px;margin-bottom:14px;background:#FFFBF0;overflow:hidden;}
.pool-proj-hd{display:flex;align-items:flex-start;gap:12px;padding:14px 18px 0;background:#FFFBF0;}
.proj-num-badge{background:var(--gd);color:white;font-size:10px;font-family:'IBM Plex Mono',monospace;border-radius:6px;padding:2px 8px;flex-shrink:0;margin-top:2px;letter-spacing:.3px;}
.pool-proj-name{font-family:'Lora',serif;font-size:14px;color:#5A3A00;font-weight:500;}
.pool-proj-aff{font-size:11px;color:#7A5010;margin-top:2px;}
.pool-proj-body{padding:12px 18px 16px;background:#FFFBF0;}
.proj-bullet-row{display:flex;align-items:flex-start;gap:8px;margin-bottom:7px;padding:7px 10px;border-radius:7px;background:#FFF8E6;border:1px solid #E8CC88;}
.proj-bullet-dot{color:#B8972A;font-size:14px;flex-shrink:0;line-height:1.6;}

.bullet-row{display:flex;align-items:flex-start;gap:8px;margin-bottom:7px;padding:7px 10px;border-radius:7px;background:var(--bg);border:1px solid var(--bd2);transition:all .12s;}
.bullet-dot{color:var(--sgl);font-size:14px;flex-shrink:0;line-height:1.6;}
.bullet-text{flex:1;font-size:11.5px;color:var(--ch);line-height:1.65;}
.bullet-edit-inp{flex:1;font-size:11.5px;line-height:1.65;min-height:60px;background:var(--sf2);border:1px solid var(--sg);border-radius:6px;padding:6px 9px;font-family:'IBM Plex Mono',monospace;color:var(--ch);outline:none;resize:vertical;}
.bullet-actions{display:flex;gap:3px;flex-shrink:0;align-items:flex-start;padding-top:2px;}
.bullet-del{background:none;border:none;cursor:pointer;color:var(--bdd);font-size:13px;padding:2px 4px;transition:color .15s;line-height:1;}
.bullet-del:hover{color:var(--rd);}
.bullet-edit-btn{background:none;border:none;cursor:pointer;color:var(--bdd);font-size:11px;padding:2px 5px;transition:color .15s;font-family:'IBM Plex Mono',monospace;line-height:1.4;}
.bullet-edit-btn:hover{color:var(--sgd);}
.chev{color:var(--st);font-size:14px;flex-shrink:0;transition:transform .2s;margin-left:6px;}
.chev.open{transform:rotate(90deg);}

/* Resume versions */
.rv-card{border-radius:12px;border:1px solid var(--bd);overflow:hidden;margin-bottom:12px;transition:box-shadow .18s;}
.rv-card:hover{box-shadow:0 2px 12px rgba(0,0,0,.07);}
.rv-hd{display:flex;align-items:center;gap:12px;padding:14px 18px;cursor:pointer;user-select:none;background:var(--sf2);}
.rv-color{width:10px;height:10px;border-radius:50%;flex-shrink:0;}
.rv-name{font-family:'Lora',serif;font-size:14px;color:var(--ch);}
.rv-role{font-size:10px;color:var(--st);margin-top:2px;letter-spacing:.3px;}
.rv-stats{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;align-items:center;}
.rv-stat{font-size:10px;padding:2px 9px;border-radius:20px;border:1px solid var(--bdd);background:var(--bg);color:var(--md);white-space:nowrap;}
.rv-status{font-size:9px;padding:2px 8px;border-radius:20px;letter-spacing:.5px;}
.rv-status.active{background:var(--phbg);border:1px solid var(--sgl);color:var(--sgd);}
.rv-status.draft{background:#FBF8EE;border:1px solid #D4A850;color:#7A5010;}
.rv-status.archived{background:var(--bg);border:1px solid var(--bdd);color:var(--st);}
.rv-body{border-top:1px solid var(--bd2);background:var(--sf);padding:18px;}
.builder-exp{border:1px solid var(--bd);border-radius:9px;margin-bottom:10px;overflow:hidden;background:var(--sf2);}
.builder-exp-hd{display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--bg);border-bottom:1px solid var(--bd2);}
.builder-bullets{padding:8px 10px;}
.bb-row{display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:7px;cursor:pointer;transition:background .12s;margin-bottom:3px;border:1px solid transparent;}
.bb-row.selected{background:var(--phbg);border-color:var(--sgl);}
.bb-row:hover:not(.selected){background:var(--bd2);}
.bb-check{width:16px;height:16px;border-radius:4px;border:1.5px solid var(--bdd);display:flex;align-items:center;justify-content:center;font-size:10px;flex-shrink:0;margin-top:2px;transition:all .15s;color:white;}
.bb-check.on{background:var(--sgd);border-color:var(--sgd);}
.bb-txt{font-size:11px;color:var(--ch);line-height:1.6;flex:1;}
.bb-txt.customized{color:var(--ea);}
.bb-cust-btn{font-size:9px;padding:1px 7px;border-radius:20px;border:1px solid var(--bdd);background:transparent;color:var(--st);cursor:pointer;font-family:'IBM Plex Mono',monospace;flex-shrink:0;margin-top:3px;transition:all .12s;}
.bb-cust-btn:hover{border-color:var(--eal);color:var(--ea);}
.bb-cust-btn.active{border-color:var(--ea);color:var(--ea);background:#FBF0EE;}

/* ── PDF-style Preview ── */
.preview-outer{background:white;border:1px solid var(--bd);border-radius:10px;overflow:hidden;}
.preview-toolbar{background:var(--bg);border-bottom:1px solid var(--bd);padding:8px 16px;display:flex;align-items:center;gap:10px;}
.preview-wrap{background:white;padding:28px 36px;font-family:'Noto Serif SC','SimSun','STSong',serif;font-size:10.5pt;line-height:1.6;color:#000;max-width:210mm;margin:0 auto;}
.preview-name{font-size:16pt;font-weight:bold;text-align:center;color:#000;margin-bottom:5px;letter-spacing:1px;}
.preview-contact{font-size:9pt;text-align:center;color:#333;margin-bottom:18px;font-family:'IBM Plex Mono',monospace;}
.preview-section{margin-bottom:14px;}
.preview-section-title{font-size:10pt;font-weight:bold;color:#000;border-bottom:1px solid #000;padding-bottom:2px;margin-bottom:8px;text-transform:none;letter-spacing:.5px;}
.preview-edu-row{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1px;}
.preview-edu-school{font-size:10.5pt;font-weight:bold;}
.preview-edu-detail{font-size:9.5pt;color:#333;margin-bottom:2px;margin-left:0;}
.preview-edu-notes{font-size:9.5pt;color:#333;padding-left:12px;position:relative;}
.preview-edu-notes::before{content:'▪';position:absolute;left:2px;color:#555;}
.preview-exp-header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1px;}
.preview-exp-co{font-size:10.5pt;font-weight:bold;}
.preview-exp-loc{font-size:9.5pt;color:#333;font-weight:normal;margin-left:6px;}
.preview-exp-period{font-size:9.5pt;color:#333;}
.preview-exp-role{font-size:10pt;color:#000;margin-bottom:4px;font-style:normal;}
.preview-bullet{font-size:9.5pt;padding-left:14px;position:relative;margin-bottom:2px;color:#000;line-height:1.65;}
.preview-bullet::before{content:'▪';position:absolute;left:2px;color:#000;}
.preview-skill-row{display:flex;font-size:9.5pt;margin-bottom:2px;}
.preview-skill-name{font-weight:bold;white-space:nowrap;min-width:80px;}

/* Applications table */
.app-table{width:100%;border-collapse:collapse;font-size:11px;}
.app-table th{text-align:left;padding:7px 10px;font-size:9px;letter-spacing:1px;text-transform:uppercase;color:var(--st);border-bottom:1px solid var(--bd);font-weight:400;}
.app-table td{padding:9px 10px;border-bottom:1px solid var(--bd2);vertical-align:middle;}
.app-table tr:hover td{background:var(--bg);}
.app-table tr:last-child td{border-bottom:none;}
.status-sel{font-size:10px;border:1px solid var(--bd);border-radius:6px;padding:3px 7px;background:var(--bg);font-family:'IBM Plex Mono',monospace;color:var(--ch);outline:none;cursor:pointer;}
.rv-badge{display:inline-flex;align-items:center;gap:5px;font-size:9px;padding:2px 8px;border-radius:20px;border:1px solid var(--bd);background:var(--bg);color:var(--md);cursor:pointer;transition:all .12s;white-space:nowrap;}
.rv-badge:hover{border-color:var(--sgl);color:var(--sgd);}
.rv-badge .dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;}

/* Companies */
.co-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;}
.co-card{background:var(--sf2);border:1px solid var(--bd);border-radius:9px;padding:11px 13px;transition:all .15s;}
.co-card:hover{border-color:var(--bdd);box-shadow:0 1px 6px rgba(0,0,0,.06);}
.tier-badge{font-size:9px;padding:2px 8px;border-radius:20px;display:inline-block;margin-bottom:6px;letter-spacing:.5px;}
.tier-A{background:#EBF3EC;color:#3D6B42;border:1px solid #9DC4A1;}
.tier-B{background:#EEF0F8;color:#354880;border:1px solid #9AA8C8;}
.tier-C{background:#F4F2EE;color:#6B6860;border:1px solid #C0BAB0;}
.co-name{font-size:12px;font-weight:500;color:var(--ch);margin-bottom:2px;}
.co-role{font-size:10px;color:var(--sgd);margin-bottom:3px;}
.co-reason{font-size:10px;color:var(--st);line-height:1.55;}
.co-applied{font-size:9px;color:var(--sgd);margin-top:5px;border-top:1px solid var(--bd2);padding-top:4px;}
.tab-pills{display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap;}
.tab-pill{padding:5px 14px;border-radius:20px;font-size:11px;font-family:'IBM Plex Mono',monospace;border:1px solid var(--bd);background:transparent;color:var(--md);cursor:pointer;transition:all .15s;}
.tab-pill.active{background:var(--sgd);border-color:var(--sgd);color:white;}
.tab-pill:hover:not(.active){border-color:var(--sgl);color:var(--sgd);}

/* Phrase lib */
.phrase-cat{font-size:9px;letter-spacing:1.2px;text-transform:uppercase;color:var(--sgd);margin-bottom:8px;margin-top:16px;font-weight:500;}
.phrase-cat:first-child{margin-top:0;}
.phrase-card{background:var(--sf2);border:1px solid var(--bd);border-radius:9px;padding:12px 14px;margin-bottom:8px;transition:all .15s;}
.phrase-card:hover{border-color:var(--bdd);}
.phrase-title{font-size:11px;font-weight:500;color:var(--ch);margin-bottom:7px;display:flex;justify-content:space-between;align-items:center;}
.phrase-body{font-size:11px;color:var(--md);line-height:1.75;white-space:pre-wrap;font-family:'IBM Plex Mono',monospace;}
.phrase-edit{background:var(--bg);border:1px solid var(--sg);border-radius:7px;padding:8px 10px;font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ch);outline:none;resize:vertical;width:100%;line-height:1.7;}

/* Banner */
.market-banner{background:linear-gradient(135deg,#1E2D20 0%,#2D4030 100%);border-radius:12px;padding:16px 20px 16px 20px;margin-bottom:16px;color:white;position:relative;}
.market-banner::after{content:'';position:absolute;right:-20px;top:-20px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.03);pointer-events:none;z-index:0;}
.banner-date{font-size:9px;letter-spacing:1px;text-transform:uppercase;color:rgba(255,255,255,.5);margin-bottom:6px;position:relative;z-index:1;padding-right:90px;}
.banner-title{font-family:'Lora',serif;font-size:15px;color:white;margin-bottom:8px;font-style:italic;position:relative;z-index:1;padding-right:90px;}
.banner-items{display:grid;grid-template-columns:1fr 1fr;gap:6px;position:relative;z-index:1;}
.banner-item{background:rgba(255,255,255,.07);border-radius:7px;padding:7px 10px;font-size:10px;line-height:1.6;color:rgba(255,255,255,.85);}
.banner-item strong{color:var(--sgl);display:block;font-size:9px;letter-spacing:.5px;margin-bottom:2px;}
.banner-refresh{position:absolute;right:16px;top:14px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.2);color:rgba(255,255,255,.85);font-size:11px;padding:6px 14px;border-radius:20px;cursor:pointer;font-family:'IBM Plex Mono',monospace;transition:all .18s;z-index:10;}
.banner-refresh:hover{background:rgba(255,255,255,.28);color:white;border-color:rgba(255,255,255,.4);}
.banner-refresh:disabled{opacity:.5;cursor:default;}
.banner-loading{color:rgba(255,255,255,.5);font-size:11px;padding:10px 0;position:relative;z-index:1;}

/* Misc */
.tag-pill{display:inline-flex;align-items:center;gap:4px;font-size:10px;padding:3px 10px;border-radius:20px;background:var(--phbg);border:1px solid var(--sgl);color:var(--sgd);margin:2px;}
.tag-pill button{background:none;border:none;cursor:pointer;color:var(--sgl);font-size:12px;line-height:1;}
.tag-pill button:hover{color:var(--rd);}
.divider{border:none;border-top:1px solid var(--bd2);margin:14px 0;}
.highlight-box{background:linear-gradient(135deg,#EBF3EC,#F5EEE6);border:1px solid var(--sgl);border-radius:10px;padding:14px 18px;margin-bottom:14px;}
.empty-state{text-align:center;padding:36px 20px;color:var(--st);}
.empty-state .eico{font-size:28px;margin-bottom:8px;}
.empty-state .etxt{font-size:12px;line-height:1.6;}
.toast{position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:var(--nav);color:white;padding:9px 20px;border-radius:20px;font-size:11px;z-index:9999;animation:tia .3s ease;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,.2);}
@keyframes tia{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:var(--bdd);border-radius:3px;}
`;

// ═══════════════════════════════════════════════════════════════════════════
export default function JobTracker() {
  const [tab, setTab] = useState("dashboard");
  const [pool, setPool] = useState(SEED_POOL);
  const [resumes, setResumes] = useState(SEED_RESUMES);
  const [applications, setApplications] = useState([]);
  const [phrases, setPhrases] = useState(SEED_PHRASES);
  const [toast, setToast] = useState("");
  const [openExps, setOpenExps] = useState({});
  const [openRvs, setOpenRvs] = useState({});
  const [editingBullets, setEditingBullets] = useState({});
  const [editingBulletTexts, setEditingBulletTexts] = useState({});
  const [rvCustomizing, setRvCustomizing] = useState({});
  const [coTab, setCoTab] = useState("A");
  const [showAddApp, setShowAddApp] = useState(false);
  const [newApp, setNewApp] = useState({ company:"", position:"", platform:"BOSS直聘", resumeVersionId:"", notes:"" });
  const [showAddExp, setShowAddExp] = useState(false);
  const [newExp, setNewExp] = useState({ company:"", location:"", role:"", period:"", desc:"" });
  const [showAddProj, setShowAddProj] = useState(false);
  const [newProj, setNewProj] = useState({ name:"", affiliation:"", period:"" });
  const [showNewRv, setShowNewRv] = useState(false);
  const [newRv, setNewRv] = useState({ name:"", targetRole:"", notes:"", color:RESUME_COLORS[0] });
  const [previewRvId, setPreviewRvId] = useState(null);
  const [marketData, setMarketData] = useState(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [phraseEditing, setPhraseEditing] = useState({});
  const [phraseEditTexts, setPhraseEditTexts] = useState({});
  const [showAddPhrase, setShowAddPhrase] = useState(false);
  const [newPhrase, setNewPhrase] = useState({ category:"", title:"", content:"" });
  const printRef = useRef();
  const [syncing, setSyncing] = useState(false);
  const [syncOk, setSyncOk] = useState(!!supabase);

  useEffect(() => {
    async function load() {
      setSyncing(true);
      try {
        const [p, rs, as, phs, mk] = await Promise.all([
          dbGet("jt2:pool"), dbGet("jt2:resumes"), dbGet("jt2:apps"),
          dbGet("jt2:phrases"), dbGet("jt2:market"),
        ]);
        if(p) setPool(p);
        if(rs) setResumes(rs);
        if(as) setApplications(as);
        if(phs) setPhrases(phs);
        if(mk) setMarketData(mk);
      } catch(e) { setSyncOk(false); }
      setSyncing(false);
    }
    load();
  }, []);

  const showToast = (msg, d=2200) => { setToast(msg); setTimeout(()=>setToast(""),d); };
  const savePool = (p) => { setPool(p); dbSet("jt2:pool", p); };
  const saveResumes = (rs) => { setResumes(rs); dbSet("jt2:resumes", rs); };
  const saveApps = (as) => { setApplications(as); dbSet("jt2:apps", as); };
  const savePhrases = (ps) => { setPhrases(ps); dbSet("jt2:phrases", ps); };

  // ── Stats ──
  const total = applications.length;
  const responded = applications.filter(a=>!["已投递","已放弃"].includes(a.status)).length;
  const interviews = applications.filter(a=>["面试邀约","面试中","终面","已offer"].includes(a.status)).length;
  const offers = applications.filter(a=>a.status==="已offer").length;
  const rejected = applications.filter(a=>a.status==="已拒").length;

  // Weekly timeline data (last 30 days)
  const timelineData = Array.from({length:14},(_,i)=>{
    const d = new Date(TODAY+"T00:00:00"); d.setDate(d.getDate()-(13-i));
    const ds = d.toISOString().split("T")[0];
    const apps = applications.filter(a=>a.date===ds);
    const interv = applications.filter(a=>a.interviewDate===ds||a.date===ds&&["面试中","面试邀约"].includes(a.status));
    return {
      day: `${d.getMonth()+1}/${d.getDate()}`,
      投递: apps.length,
      面试: interv.filter(a=>["面试邀约","面试中","终面"].includes(a.status)).length,
    };
  });

  // Cumulative data
  const cumData = (() => {
    const sorted = [...applications].sort((a,b)=>a.date>b.date?1:-1);
    let cum=0;
    return Array.from({length:14},(_,i)=>{
      const d=new Date(TODAY+"T00:00:00"); d.setDate(d.getDate()-(13-i));
      const ds=d.toISOString().split("T")[0];
      cum+=sorted.filter(a=>a.date===ds).length;
      return {day:`${d.getMonth()+1}/${d.getDate()}`,累计投递:cum};
    });
  })();

  // ── Pool helpers ──
  const updateBulletText = (expId, bulletId, text) => {
    savePool({...pool, experiences:pool.experiences.map(exp=>exp.id!==expId?exp:{...exp,bullets:exp.bullets.map(b=>b.id===bulletId?{...b,text}:b)})});
  };
  const deleteBullet = (expId, bulletId) => {
    savePool({...pool, experiences:pool.experiences.map(exp=>exp.id!==expId?exp:{...exp,bullets:exp.bullets.filter(b=>b.id!==bulletId)})});
    showToast("已删除");
  };
  const addBullet = (expId, text) => {
    if(!text.trim()) return;
    const id=genId("b");
    savePool({...pool, experiences:pool.experiences.map(exp=>exp.id!==expId?exp:{...exp,bullets:[...exp.bullets,{id,text}]})});
    showToast("✓ 已添加");
  };
  const addExperience = () => {
    if(!newExp.company||!newExp.role){showToast("请填写公司名和岗位",2500);return;}
    const exp={id:genId("exp"),...newExp,bullets:[]};
    savePool({...pool,experiences:[...pool.experiences,exp]});
    setNewExp({company:"",location:"",role:"",period:"",desc:""});
    setShowAddExp(false);
    showToast("✓ 已添加工作经历");
  };
  const addProject = () => {
    if(!newProj.name){showToast("请填写项目名称",2500);return;}
    const proj={id:genId("proj"),...newProj,bullets:[]};
    savePool({...pool,projects:[...(pool.projects||[]),proj]});
    setNewProj({name:"",affiliation:"",period:""});
    setShowAddProj(false);
    showToast("✓ 已添加项目经历");
  };
  const addProjBullet = (projId, text) => {
    if(!text.trim()) return;
    const id=genId("pb");
    savePool({...pool,projects:(pool.projects||[]).map(p=>p.id!==projId?p:{...p,bullets:[...p.bullets,{id,text}]})});
    showToast("✓ 已添加");
  };
  const deleteProjBullet = (projId, bulletId) => {
    savePool({...pool,projects:(pool.projects||[]).map(p=>p.id!==projId?p:{...p,bullets:p.bullets.filter(b=>b.id!==bulletId)})});
    showToast("已删除");
  };
  const updateProjBulletText = (projId, bulletId, text) => {
    savePool({...pool,projects:(pool.projects||[]).map(p=>p.id!==projId?p:{...p,bullets:p.bullets.map(b=>b.id===bulletId?{...b,text}:b)})});
  };

  // ── Resume helpers ──
  const countSelected = (rv) => Object.values(rv.selectedBullets||{}).reduce((acc,arr)=>acc+arr.length,0);
  const toggleBulletInRv = (rvId, expId, bulletId) => {
    const rv=resumes.find(r=>r.id===rvId); if(!rv) return;
    const sel=rv.selectedBullets||{};
    const expSel=sel[expId]||[];
    const newExpSel=expSel.includes(bulletId)?expSel.filter(b=>b!==bulletId):[...expSel,bulletId];
    saveResumes(resumes.map(r=>r.id===rvId?{...rv,selectedBullets:{...sel,[expId]:newExpSel}}:r));
  };
  const setCustomBullet = (rvId, bulletId, text) => {
    const rv=resumes.find(r=>r.id===rvId); if(!rv) return;
    const cust={...(rv.customizedBullets||{})};
    if(text===null)delete cust[bulletId]; else cust[bulletId]=text;
    saveResumes(resumes.map(r=>r.id===rvId?{...rv,customizedBullets:cust}:r));
  };
  const updateRvField = (rvId, field, value) => saveResumes(resumes.map(r=>r.id===rvId?{...r,[field]:value}:r));
  const addResume = () => {
    if(!newRv.name){showToast("请填写版本名称",2500);return;}
    const rv={id:genId("rv"),...newRv,createdAt:TODAY,status:"draft",selectedBullets:{},customizedBullets:{},includeSummary:true,includeProjects:false,includeEducation:true,customSummary:""};
    saveResumes([...resumes,rv]);
    setNewRv({name:"",targetRole:"",notes:"",color:RESUME_COLORS[0]});
    setShowNewRv(false);
    showToast("✓ 新版本已创建");
  };
  const duplicateRv = (rvId) => {
    const rv=resumes.find(r=>r.id===rvId); if(!rv) return;
    saveResumes([...resumes,{...rv,id:genId("rv"),name:rv.name+" (复制)",status:"draft",createdAt:TODAY}]);
    showToast("✓ 已复制");
  };
  const deleteRv = (rvId) => {
    if(!window.confirm("确认删除？"))return;
    saveResumes(resumes.filter(r=>r.id!==rvId));
    showToast("已删除");
  };

  // ── App helpers ──
  const addApplication = () => {
    if(!newApp.company||!newApp.position){showToast("请填写公司和职位",2500);return;}
    const app={...newApp,id:Date.now(),date:TODAY,status:"已投递"};
    saveApps([app,...applications]);
    setNewApp({company:"",position:"",platform:"BOSS直聘",resumeVersionId:"",notes:""});
    setShowAddApp(false);
    showToast("✓ 投递记录已添加");
  };
  const updateAppStatus = (id,status) => saveApps(applications.map(a=>a.id===id?{...a,status}:a));
  const deleteApp = (id) => { saveApps(applications.filter(a=>a.id!==id)); showToast("已删除"); };
  const getRvById = (id) => resumes.find(r=>r.id===id);

  // ── Market fetch ──
  const fetchMarket = async () => {
    setMarketLoading(true);
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          system:"你是一位专注于互联网行业的求职顾问，熟悉国内大厂招聘趋势、岗位HC变化和求职策略。请根据你对互联网行业招聘市场的了解，为正在求职的候选人提供有价值的市场洞察。只输出JSON，不要加任何markdown代码块或其他文字。",
          messages:[{role:"user",content:`当前日期：${new Date().toLocaleDateString("zh-CN")}。
候选人背景：字节跳动2.5年（机审产品运营 + 抖音创作者体验运营），百度数字人直播产品运营（试用期），现在在求职中，目标岗位：产品运营/内容安全运营/创作者运营，目标薪资18-25k，北京。

请基于你对2024-2025年互联网行业招聘市场的了解，生成以下JSON格式的市场动态分析：
{"date":"${new Date().toLocaleDateString("zh-CN")}","summary":"一句话概括当前该方向求职市场","items":[{"company":"公司名","role":"岗位方向","signal":"该公司/方向的招聘信号或建议","sentiment":"positive/neutral/negative"}],"tip":"针对该候选人背景的今日求职建议"}

items中包含5-6条，覆盖：快手、小红书、B站、美团、腾讯、字节跳动。请确保只返回JSON。`}],
        }),
      });
      const data = await resp.json();
      if(data.error) throw new Error(data.error.message);
      const texts = data.content.filter(c=>c.type==="text").map(c=>c.text).join("");
      const clean = texts.replace(/```json[\s\S]*?```/g, t=>t.slice(7,-3)).replace(/```/g,"").trim();
      const parsed = JSON.parse(clean);
      setMarketData(parsed);
      try{localStorage.setItem("jt2:market",JSON.stringify(parsed));}catch{}
      dbSet("jt2:market", parsed);
      showToast("✓ 市场动态已更新");
    } catch(e) {
      showToast("获取失败：" + (e.message||"请检查网络后重试"), 4000);
    }
    setMarketLoading(false);
  };

  // ── PDF Preview ──
  const buildPreview = (rv) => {
    if(!rv) return null;
    const allExps = pool.experiences;
    return (
      <div className="preview-wrap" ref={printRef} id="resume-preview">
        <div className="preview-name">{pool.personalInfo.name}</div>
        <div className="preview-contact">
          {[pool.personalInfo.phone, pool.personalInfo.email, pool.personalInfo.city].filter(Boolean).join("  |  ")}
        </div>

        {pool.education?.length > 0 && rv.includeEducation !== false && (
          <div className="preview-section">
            <div className="preview-section-title">教育背景</div>
            {pool.education.map(edu => (
              <div key={edu.id} style={{marginBottom:7}}>
                <div className="preview-edu-row">
                  <span className="preview-edu-school">{edu.school}</span>
                  <span style={{fontSize:"9.5pt",color:"#333"}}>{edu.period}　{edu.city}</span>
                </div>
                <div className="preview-edu-detail">{edu.degree}　{edu.major}</div>
                {edu.notes && edu.notes.split("|").map((note,i) => (
                  <div key={i} className="preview-edu-notes">{note.trim()}</div>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="preview-section">
          <div className="preview-section-title">工作经历</div>
          {allExps.map(exp=>{
            const selBullets=(rv.selectedBullets?.[exp.id]||[]).map(bid=>{
              const orig=exp.bullets.find(b=>b.id===bid);
              const custom=rv.customizedBullets?.[bid];
              return {id:bid,text:custom||orig?.text};
            }).filter(b=>b.text);
            if(!selBullets.length) return null;
            return (
              <div key={exp.id} style={{marginBottom:11}}>
                <div className="preview-exp-header">
                  <span><span className="preview-exp-co">{exp.company}</span>{exp.location&&<span className="preview-exp-loc">{exp.location}</span>}</span>
                  <span className="preview-exp-period">{exp.period}</span>
                </div>
                <div className="preview-exp-role">（{exp.role}）</div>
                {selBullets.map(b=>(
                  <div key={b.id} className="preview-bullet">{b.text}</div>
                ))}
              </div>
            );
          })}
        </div>

        {(() => {
          const projsWithSel = (pool.projects||[]).map(proj=>({
            proj,
            selBullets: (rv.selectedBullets?.[proj.id]||[]).map(bid=>proj.bullets.find(b=>b.id===bid)).filter(Boolean)
          })).filter(({selBullets})=>selBullets.length>0);
          if(!projsWithSel.length) return null;
          return (
            <div className="preview-section">
              <div className="preview-section-title">项目经历</div>
              {projsWithSel.map(({proj, selBullets})=>(
                <div key={proj.id} style={{marginBottom:10}}>
                  <div className="preview-exp-header">
                    <span className="preview-exp-co">{proj.name}</span>
                    <span style={{fontSize:"9pt",color:"#555"}}>{proj.period}</span>
                  </div>
                  {proj.affiliation && <div style={{fontSize:"9.5pt",color:"#555",marginBottom:3}}>所属业务：{proj.affiliation}</div>}
                  {selBullets.map(b=><div key={b.id} className="preview-bullet">{b.text}</div>)}
                </div>
              ))}
            </div>
          );
        })()}

        <div className="preview-section">
          <div className="preview-section-title">专业技能</div>
          {pool.skills.map(sg=>(
            <div key={sg.id} className="preview-skill-row">
              <span className="preview-skill-name">{sg.category}：</span>
              <span>{sg.items.join("、")}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const handleExportWord = (rv) => {
    if(!rv) return;
    const allExps = pool.experiences;
    // Build resume content as Word-compatible HTML
    const eduRows = (pool.education||[]).filter(()=>rv.includeEducation!==false).map(edu=>`
      <p style="margin:0;font-size:10.5pt;"><b>${edu.school}</b><span style="float:right;font-size:9.5pt;color:#444;">${edu.period}　${edu.city||''}</span></p>
      <p style="margin:0 0 2pt;font-size:9.5pt;color:#333;">${edu.degree}　${edu.major}</p>
      ${(edu.notes||'').split('|').filter(Boolean).map(n=>`<p style="margin:0 0 1pt;font-size:9.5pt;color:#333;padding-left:12pt;">▪ ${n.trim()}</p>`).join('')}
      <p style="margin-bottom:6pt;"></p>
    `).join('');

    const expRows = allExps.map(exp=>{
      const selBullets=(rv.selectedBullets?.[exp.id]||[]).map(bid=>{
        const orig=exp.bullets.find(b=>b.id===bid);
        const custom=rv.customizedBullets?.[bid];
        return custom||orig?.text;
      }).filter(Boolean);
      if(!selBullets.length) return '';
      return `
        <p style="margin:0;font-size:10.5pt;"><b>${exp.company}</b><span style="font-size:9.5pt;color:#444;font-weight:normal;"> ${exp.location||''}</span><span style="float:right;font-size:9.5pt;color:#444;">${exp.period}</span></p>
        <p style="margin:0 0 3pt;font-size:10pt;color:#333;">（${exp.role}）</p>
        ${selBullets.map(t=>`<p style="margin:0 0 2pt;font-size:9.5pt;padding-left:12pt;">▪ ${t}</p>`).join('')}
        <p style="margin-bottom:8pt;"></p>
      `;
    }).join('');

    const projRows = (pool.projects||[]).map(proj=>{
      const selBullets=(rv.selectedBullets?.[proj.id]||[]).map(bid=>proj.bullets.find(b=>b.id===bid)?.text).filter(Boolean);
      if(!selBullets.length) return '';
      return `
        <p style="margin:0;font-size:10.5pt;"><b>${proj.name}</b><span style="float:right;font-size:9.5pt;color:#444;">${proj.period||''}</span></p>
        ${proj.affiliation?`<p style="margin:0 0 3pt;font-size:9.5pt;color:#555;">所属业务：${proj.affiliation}</p>`:''}
        ${selBullets.map(t=>`<p style="margin:0 0 2pt;font-size:9.5pt;padding-left:12pt;">▪ ${t}</p>`).join('')}
        <p style="margin-bottom:8pt;"></p>
      `;
    }).join('');

    const skillRows = pool.skills.map(sg=>`
      <p style="margin:0 0 2pt;font-size:9.5pt;"><b>${sg.category}：</b>${sg.items.join('、')}</p>
    `).join('');

    const sectionTitle = (t) => `<p style="margin:0 0 4pt;font-size:10pt;font-weight:bold;border-bottom:1pt solid #000;padding-bottom:2pt;">${t}</p>`;

    const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8">
<style>
  body{font-family:'宋体','SimSun',serif;font-size:10.5pt;color:#000;margin:2.5cm 2cm;}
  p{margin:0 0 2pt;}
</style>
</head>
<body>
  <p style="font-size:16pt;font-weight:bold;text-align:center;letter-spacing:2pt;margin-bottom:4pt;">${pool.personalInfo.name}</p>
  <p style="font-size:9pt;text-align:center;color:#444;margin-bottom:14pt;">${[pool.personalInfo.phone,pool.personalInfo.email,pool.personalInfo.city].filter(Boolean).join('  |  ')}</p>
  ${eduRows ? sectionTitle('教育背景')+eduRows : ''}
  ${sectionTitle('工作经历')}${expRows}
  ${projRows ? sectionTitle('项目经历')+projRows : ''}
  ${sectionTitle('专业技能')}${skillRows}
</body></html>`;

    const blob = new Blob([html], {type:'application/msword'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pool.personalInfo.name}_简历_${rv.name.replace(/\s/g,'')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ 已导出 Word 文件，请用 Word/WPS 打开", 3000);
  };

  // ── Phrase helpers ──
  const getPhraseCategories = () => [...new Set(phrases.map(p=>p.category))];
  const savePhrase = (id, field, value) => savePhrases(phrases.map(p=>p.id===id?{...p,[field]:value}:p));
  const deletePhrase = (id) => { if(!window.confirm("确认删除？"))return; savePhrases(phrases.filter(p=>p.id!==id)); showToast("已删除"); };
  const addPhrase = () => {
    if(!newPhrase.category||!newPhrase.content){showToast("请填写分类和内容",2500);return;}
    savePhrases([...phrases,{id:genId("ph"),title:newPhrase.title||"无标题",...newPhrase}]);
    setNewPhrase({category:"",title:"",content:""});
    setShowAddPhrase(false);
    showToast("✓ 已添加话术");
  };

  // ═══ RENDER ════════════════════════════════════════════════════════════
  return (
    <>
      <style>{css}</style>
      <div className="app">
        <header className="header">
          <div className="hrow">
            <div>
              <div className="logo">Job<em>Tracker</em></div>
              <div className="logo-sub">李颖敏 · 求职管理中心</div>
            </div>
            <div className="dinf">
              <div className="dbig">{new Date().toLocaleDateString("zh-CN",{month:"short",day:"numeric"})}</div>
              <div className="dsub">{new Date().toLocaleDateString("zh-CN",{weekday:"long"})}</div>
              <div style={{fontSize:11,color:"var(--sgd)",marginTop:3,fontWeight:500}}>
                {total>0?`累计投递 ${total} 份 · 面试转化 ${total?Math.round(interviews/total*100):0}%`:"开始记录求职进程"}
              </div>
              <div style={{fontSize:9,marginTop:4,display:"flex",alignItems:"center",gap:4,justifyContent:"flex-end"}}>
                {syncing
                  ? <><span style={{width:6,height:6,borderRadius:"50%",background:"#B8972A",display:"inline-block",animation:"pulse 1s infinite"}}/>
                      <span style={{color:"#B8972A"}}>同步中...</span></>
                  : supabase && syncOk
                  ? <><span style={{width:6,height:6,borderRadius:"50%",background:"var(--sgd)",display:"inline-block"}}/>
                      <span style={{color:"var(--sgd)"}}>云端已同步</span></>
                  : supabase
                  ? <><span style={{width:6,height:6,borderRadius:"50%",background:"var(--rd)",display:"inline-block"}}/>
                      <span style={{color:"var(--rd)"}}>同步失败</span></>
                  : <><span style={{width:6,height:6,borderRadius:"50%",background:"var(--st)",display:"inline-block"}}/>
                      <span style={{color:"var(--st)"}}>本地存储</span></>
                }
              </div>
            </div>
          </div>
          <nav className="nav">
            {[["dashboard","📊 看板"],["pool","🗂️ 内容池"],["resumes","📄 简历版本"],["applications","📤 投递记录"],["companies","🏢 目标公司"],["phrases","💬 话术库"]].map(([id,lb])=>(
              <button key={id} className={`nbtn${tab===id?" active":""}`} onClick={()=>setTab(id)}>{lb}</button>
            ))}
          </nav>
        </header>

        {/* ═══ DASHBOARD ═══ */}
        {tab==="dashboard" && (
          <div>
            <div className="seh"><h2 className="set">求职看板</h2></div>
            <div className="stat-grid">
              {[["total",total,"累计投递"],["responded",responded,"已获回复"],["interviews",interviews,"面试邀约"],["offers",offers,"Offer数"],["rejected",rejected,"已拒"],["resumes",resumes.length,"简历版本"]].map(([k,v,l])=>(
                <div key={k} className="stat-box">
                  <div className="stat-v" style={k==="offers"&&v>0?{color:"var(--sgd)"}:k==="rejected"?{color:"var(--rd)"}:{}}>{v}</div>
                  <div className="stat-l">{l}</div>
                </div>
              ))}
            </div>

            {total>0 ? (
              <>
                <div className="two-col">
                  <div className="card">
                    <div className="ct"><span className="ico">📈</span>近14日每日投递 & 面试</div>
                    <div className="cwrap-lg">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={timelineData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#DDD7CC"/>
                          <XAxis dataKey="day" tick={{fontSize:9,fill:"#A8A49C"}}/>
                          <YAxis allowDecimals={false} tick={{fontSize:9,fill:"#A8A49C"}}/>
                          <Tooltip contentStyle={{fontFamily:"IBM Plex Mono,monospace",fontSize:11,background:"#F8F4EE",border:"1px solid #DDD7CC"}}/>
                          <Legend wrapperStyle={{fontSize:10}}/>
                          <Bar dataKey="投递" fill="#9DC4A1" radius={[3,3,0,0]}/>
                          <Line type="monotone" dataKey="面试" stroke="#9B6B42" strokeWidth={2} dot={{r:3}} activeDot={{r:5}}/>
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="card">
                    <div className="ct"><span className="ico">📉</span>累计投递趋势</div>
                    <div className="cwrap-lg">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={cumData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#DDD7CC"/>
                          <XAxis dataKey="day" tick={{fontSize:9,fill:"#A8A49C"}}/>
                          <YAxis allowDecimals={false} tick={{fontSize:9,fill:"#A8A49C"}}/>
                          <Tooltip contentStyle={{fontFamily:"IBM Plex Mono,monospace",fontSize:11,background:"#F8F4EE",border:"1px solid #DDD7CC"}}/>
                          <Line type="monotone" dataKey="累计投递" stroke="#3D6B42" strokeWidth={2.5} dot={false}/>
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
                <div className="card">
                  <div className="ct"><span className="ico">🔽</span>转化漏斗</div>
                  {[["简历投递",total,1],["获得回复",responded,total],["面试邀约",interviews,total],["终面阶段",applications.filter(a=>["终面","已offer"].includes(a.status)).length,total],["拿到Offer",offers,total]].map(([l,v,base])=>(
                    <div key={l} style={{marginBottom:9}}>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                        <span style={{fontSize:11,color:"var(--md)"}}>{l}</span>
                        <span style={{fontSize:11,fontWeight:500}}>{v}{base>1&&<span style={{fontSize:9,color:"var(--st)",marginLeft:4}}>{Math.round(v/base*100)}%</span>}</span>
                      </div>
                      <div className="prog-bar"><div className="prog-fill" style={{width:`${base>0?Math.round(v/base*100):0}%`,background:"var(--sg)"}}/></div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="card"><div className="empty-state"><div className="eico">📊</div><div className="etxt">添加投递记录后这里会显示图表</div></div></div>
            )}

            <div className="card">
              <div className="ct"><span className="ico">⚡</span>快速操作</div>
              <div className="btn-row">
                <button className="btn bprim" onClick={()=>{setShowAddApp(true);setTab("applications");}}>＋ 添加投递记录</button>
                <button className="btn bearth" onClick={()=>{setShowNewRv(true);setTab("resumes");}}>＋ 创建简历版本</button>
                <button className="btn boutl" onClick={()=>setTab("pool")}>📝 编辑内容池</button>
                <button className="btn boutl" onClick={()=>setTab("phrases")}>💬 话术库</button>
              </div>
            </div>
          </div>
        )}

        {/* ═══ POOL ═══ */}
        {tab==="pool" && (
          <div>
            <div className="seh">
              <h2 className="set">简历内容池</h2>
              <button className="btn boutl bsm" onClick={()=>{setShowAddExp(p=>!p);setShowAddProj(false);}}>
                {showAddExp?"✕ 取消":"＋ 添加工作经历"}
              </button>
            </div>
            <div className="highlight-box" style={{fontSize:12,color:"var(--md)",lineHeight:1.75}}>
              📌 内容池是所有经历的原始库。每段经历包含：<strong style={{color:"var(--sgd)"}}>整体描述（大段背景）</strong> + <strong style={{color:"var(--sgd)"}}>逐条经历 bullet（含数据支撑）</strong>。在「简历版本」中从这里选取条目组合。
            </div>

            {/* Personal info */}
            <div className="card">
              <div className="ct"><span className="ico">👤</span>个人信息</div>
              <div className="form-grid">
                {[["name","姓名"],["phone","电话"],["email","邮箱"],["city","城市"],["wechat","微信（选填）"]].map(([k,l])=>(
                  <div className="fl" key={k}><label>{l}</label><input type="text" value={pool.personalInfo[k]||""} onChange={e=>savePool({...pool,personalInfo:{...pool.personalInfo,[k]:e.target.value}})}/></div>
                ))}
              </div>
            </div>

            {showAddExp && (
              <div className="form-section">
                <div className="form-section-title">添加新工作经历</div>
                <div className="form-grid">
                  <div className="fl"><label>公司名称 *</label><input type="text" value={newExp.company} onChange={e=>setNewExp(p=>({...p,company:e.target.value}))}/></div>
                  <div className="fl"><label>职位名称 *</label><input type="text" value={newExp.role} onChange={e=>setNewExp(p=>({...p,role:e.target.value}))}/></div>
                  <div className="fl"><label>工作地点</label><input type="text" placeholder="北京" value={newExp.location} onChange={e=>setNewExp(p=>({...p,location:e.target.value}))}/></div>
                  <div className="fl"><label>在职时间</label><input type="text" placeholder="2022.06 – 2025.01" value={newExp.period} onChange={e=>setNewExp(p=>({...p,period:e.target.value}))}/></div>
                </div>
                <div className="fl"><label>工作描述（整体背景，段落文本）</label><textarea rows={3} value={newExp.desc} onChange={e=>setNewExp(p=>({...p,desc:e.target.value}))}/></div>
                <div className="btn-row">
                  <button className="btn bprim" onClick={addExperience}>确认添加</button>
                  <button className="btn boutl" onClick={()=>{setShowAddExp(false);setNewExp({company:"",location:"",role:"",period:"",desc:""});}}>取消</button>
                </div>
              </div>
            )}

            {/* ── 工作经历（编号 + 平铺展开）── */}
            <div className="pool-section-header">
              <div className="pool-section-label">
                <span className="sec-num">工作经历</span>
                <span style={{fontSize:12,color:"var(--st)"}}>共 {pool.experiences.length} 段</span>
              </div>
            </div>

            {pool.experiences.map((exp, idx)=>{
              return (
                <div className="pool-exp" key={exp.id}>
                  <div className="pool-exp-hd">
                    <span className="exp-num-badge">0{idx+1}</span>
                    <div style={{flex:1}}>
                      <div className="pool-exp-co">{exp.company}{exp.location&&<span style={{fontSize:10,color:"var(--st)",fontWeight:400,marginLeft:7}}>{exp.location}</span>}</div>
                      <div className="pool-exp-role">{exp.role}</div>
                    </div>
                    <div className="pool-exp-meta">
                      <span className="pool-exp-period">{exp.period}</span>
                      <span style={{fontSize:10,color:"var(--st)"}}>{exp.bullets.length}条</span>
                      <button className="bghst" style={{fontSize:10}} onClick={()=>{if(window.confirm("确认删除该工作经历？"))savePool({...pool,experiences:pool.experiences.filter(ex=>ex.id!==exp.id)});}}>删除</button>
                    </div>
                  </div>
                  <div className="pool-exp-body">
                    <div className="fl" style={{marginBottom:12}}>
                      <label>整体工作描述（背景段落）</label>
                      <textarea rows={3} value={exp.desc||""} onChange={e=>savePool({...pool,experiences:pool.experiences.map(ex=>ex.id!==exp.id?ex:{...ex,desc:e.target.value})})}/>
                    </div>
                    <div style={{fontSize:9,letterSpacing:"1px",textTransform:"uppercase",color:"var(--sgd)",marginBottom:8,fontWeight:500}}>经历条目 Bullets（事件 + 数据结果）</div>
                    {exp.bullets.map(b=>{
                      const eKey=`${exp.id}__${b.id}`;
                      const isEditing=editingBullets[eKey];
                      return (
                        <div className="bullet-row" key={b.id}>
                          <span className="bullet-dot">·</span>
                          {!isEditing ? (
                            <span className="bullet-text">{b.text}</span>
                          ) : (
                            <textarea className="bullet-edit-inp" value={editingBulletTexts[eKey]??b.text} rows={3}
                              onChange={e=>setEditingBulletTexts(p=>({...p,[eKey]:e.target.value}))}
                              onKeyDown={e=>{if(e.key==="Escape")setEditingBullets(p=>({...p,[eKey]:false}));}}
                            />
                          )}
                          <div className="bullet-actions">
                            {!isEditing ? (
                              <button className="bullet-edit-btn" onClick={()=>{setEditingBullets(p=>({...p,[eKey]:true}));setEditingBulletTexts(p=>({...p,[eKey]:b.text}));}}>✎</button>
                            ) : (
                              <>
                                <button className="bullet-edit-btn" style={{color:"var(--sgd)"}} onClick={()=>{updateBulletText(exp.id,b.id,editingBulletTexts[eKey]??b.text);setEditingBullets(p=>({...p,[eKey]:false}));showToast("✓ 已保存");}}>✓</button>
                                <button className="bullet-edit-btn" onClick={()=>setEditingBullets(p=>({...p,[eKey]:false}))}>✕</button>
                              </>
                            )}
                            <button className="bullet-del" onClick={()=>deleteBullet(exp.id,b.id)}>×</button>
                          </div>
                        </div>
                      );
                    })}
                    <BulletAdder onAdd={(text)=>addBullet(exp.id,text)}/>
                  </div>
                </div>
              );
            })}

            {/* ── 项目经历（平铺，琥珀色区分）── */}
            <div className="pool-section-header" style={{marginTop:24}}>
              <div className="pool-section-label">
                <span className="sec-num" style={{background:"var(--gd)"}}>项目经历</span>
                <span style={{fontSize:12,color:"var(--st)"}}>共 {(pool.projects||[]).length} 个</span>
              </div>
              <button className="btn bsm" style={{background:"#B8972A",color:"white"}} onClick={()=>{setShowAddProj(p=>!p);setShowAddExp(false);}}>
                {showAddProj?"✕ 取消":"＋ 添加项目经历"}
              </button>
            </div>

            {showAddProj && (
              <div className="form-section" style={{background:"#FFF8E6",borderColor:"#D4A850"}}>
                <div className="form-section-title" style={{color:"#7A5010"}}>添加新项目经历</div>
                <div className="form-grid">
                  <div className="fl"><label>项目名称 *</label><input type="text" value={newProj.name} onChange={e=>setNewProj(p=>({...p,name:e.target.value}))}/></div>
                  <div className="fl"><label>所属业务/平台</label><input type="text" placeholder="百度电商商业业务部 / 慧播星" value={newProj.affiliation} onChange={e=>setNewProj(p=>({...p,affiliation:e.target.value}))}/></div>
                  <div className="fl"><label>时间</label><input type="text" placeholder="2024.12 – 2025.02" value={newProj.period} onChange={e=>setNewProj(p=>({...p,period:e.target.value}))}/></div>
                </div>
                <div className="btn-row">
                  <button className="btn bprim" style={{background:"var(--gd)"}} onClick={addProject}>确认添加</button>
                  <button className="btn boutl" onClick={()=>{setShowAddProj(false);setNewProj({name:"",affiliation:"",period:""});}}>取消</button>
                </div>
              </div>
            )}

            {(pool.projects||[]).length===0 && !showAddProj && (
              <div style={{textAlign:"center",padding:"20px",color:"var(--st)",fontSize:12,background:"#FFFBF0",border:"1px dashed #D4A850",borderRadius:10,marginBottom:14}}>
                暂无项目经历，点击上方「＋ 添加项目经历」
              </div>
            )}

            {(pool.projects||[]).map((proj, idx)=>{
              return (
                <div className="pool-proj" key={proj.id}>
                  <div className="pool-proj-hd">
                    <span className="proj-num-badge">P{idx+1}</span>
                    <div style={{flex:1}}>
                      <div className="pool-proj-name">{proj.name}</div>
                      {proj.affiliation && <div className="pool-proj-aff">{proj.affiliation}</div>}
                    </div>
                    <div className="pool-exp-meta">
                      <span style={{fontSize:10,color:"#7A5010",whiteSpace:"nowrap"}}>{proj.period}</span>
                      <span style={{fontSize:10,color:"var(--st)"}}>{proj.bullets.length}条</span>
                      <button className="bghst" style={{fontSize:10}} onClick={()=>{if(window.confirm("确认删除该项目经历？"))savePool({...pool,projects:(pool.projects||[]).filter(p=>p.id!==proj.id)});}}>删除</button>
                    </div>
                  </div>
                  <div className="pool-proj-body">
                    <div style={{fontSize:9,letterSpacing:"1px",textTransform:"uppercase",color:"#7A5010",marginBottom:8,fontWeight:500}}>项目条目（背景 / 动作 / 收益）</div>
                    {proj.bullets.map(b=>{
                      const eKey=`proj__${proj.id}__${b.id}`;
                      const isEditing=editingBullets[eKey];
                      return (
                        <div className="proj-bullet-row" key={b.id}>
                          <span className="proj-bullet-dot">·</span>
                          {!isEditing ? (
                            <span className="bullet-text">{b.text}</span>
                          ) : (
                            <textarea className="bullet-edit-inp" style={{borderColor:"#D4A850"}} value={editingBulletTexts[eKey]??b.text} rows={3}
                              onChange={e=>setEditingBulletTexts(p=>({...p,[eKey]:e.target.value}))}
                              onKeyDown={e=>{if(e.key==="Escape")setEditingBullets(p=>({...p,[eKey]:false}));}}
                            />
                          )}
                          <div className="bullet-actions">
                            {!isEditing ? (
                              <button className="bullet-edit-btn" onClick={()=>{setEditingBullets(p=>({...p,[eKey]:true}));setEditingBulletTexts(p=>({...p,[eKey]:b.text}));}}>✎</button>
                            ) : (
                              <>
                                <button className="bullet-edit-btn" style={{color:"#7A5010"}} onClick={()=>{updateProjBulletText(proj.id,b.id,editingBulletTexts[eKey]??b.text);setEditingBullets(p=>({...p,[eKey]:false}));showToast("✓ 已保存");}}>✓</button>
                                <button className="bullet-edit-btn" onClick={()=>setEditingBullets(p=>({...p,[eKey]:false}))}>✕</button>
                              </>
                            )}
                            <button className="bullet-del" onClick={()=>deleteProjBullet(proj.id,b.id)}>×</button>
                          </div>
                        </div>
                      );
                    })}
                    <BulletAdder onAdd={(text)=>addProjBullet(proj.id,text)} amber/>
                  </div>
                </div>
              );
            })}

            {/* Skills */}
            <div className="card" style={{marginTop:4}}>
              <div className="ct"><span className="ico">🛠️</span>技能清单</div>
              {pool.skills.map((sg,si)=>(
                <div key={sg.id} style={{marginBottom:12,paddingBottom:12,borderBottom:si<pool.skills.length-1?"1px dashed var(--bd2)":"none"}}>
                  <div style={{fontSize:10,letterSpacing:"1px",textTransform:"uppercase",color:"var(--sgd)",marginBottom:6}}>{sg.category}</div>
                  <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                    {sg.items.map((item,ii)=>(
                      <span key={ii} className="tag-pill">{item}
                        <button onClick={()=>savePool({...pool,skills:pool.skills.map((s,i)=>i===si?{...s,items:s.items.filter((_,j)=>j!==ii)}:s)})}>×</button>
                      </span>
                    ))}
                  </div>
                  <SkillAdder onAdd={(text)=>{savePool({...pool,skills:pool.skills.map((s,i)=>i===si?{...s,items:[...s.items,text]}:s)});showToast("✓ 已添加");}}/>
                </div>
              ))}
            </div>

            {/* Education */}
            <div className="card">
              <div className="ct"><span className="ico">🎓</span>教育背景</div>
              {(pool.education||[]).map((edu,ei)=>(
                <div key={edu.id} style={{marginBottom:14,paddingBottom:14,borderBottom:ei<(pool.education.length-1)?"1px dashed var(--bd2)":"none"}}>
                  <div className="form-grid">
                    {[["school","学校"],["degree","学历"],["major","专业"],["period","在校时间"],["city","城市"],["notes","荣誉/奖学金（用|分隔）"]].map(([k,l])=>(
                      <div className="fl" key={k} style={k==="notes"?{gridColumn:"1/-1"}:{}}><label>{l}</label>
                        <input type="text" value={edu[k]||""} onChange={e=>savePool({...pool,education:pool.education.map((ed,i)=>i===ei?{...ed,[k]:e.target.value}:ed)})}/>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ RESUMES ═══ */}
        {tab==="resumes" && (
          <div>
            <div className="seh">
              <h2 className="set">我的简历版本</h2>
              <button className="btn bprim" onClick={()=>setShowNewRv(p=>!p)}>{showNewRv?"✕ 取消":"＋ 新建版本"}</button>
            </div>
            <div className="highlight-box" style={{fontSize:12,color:"var(--md)",lineHeight:1.75}}>
              🗂️ 每个版本从内容池选取条目，可在条目级修改文字。预览格式与PDF投递版完全一致，支持打印/导出PDF。
            </div>

            {showNewRv && (
              <div className="form-section">
                <div className="form-section-title">新建简历版本</div>
                <div className="form-grid">
                  <div className="fl"><label>版本名称 *</label><input type="text" placeholder="内容安全专项版" value={newRv.name} onChange={e=>setNewRv(p=>({...p,name:e.target.value}))}/></div>
                  <div className="fl"><label>目标岗位方向</label><input type="text" placeholder="内容安全 / 平台治理" value={newRv.targetRole} onChange={e=>setNewRv(p=>({...p,targetRole:e.target.value}))}/></div>
                </div>
                <div className="fl"><label>投递策略备注</label><input type="text" value={newRv.notes} onChange={e=>setNewRv(p=>({...p,notes:e.target.value}))}/></div>
                <div className="fl">
                  <label>颜色标识</label>
                  <div style={{display:"flex",gap:7,marginTop:2}}>
                    {RESUME_COLORS.map(c=>(
                      <div key={c} onClick={()=>setNewRv(p=>({...p,color:c}))} style={{width:20,height:20,borderRadius:"50%",background:c,cursor:"pointer",border:newRv.color===c?"3px solid var(--ch)":"2px solid transparent",transition:"border .12s"}}/>
                    ))}
                  </div>
                </div>
                <button className="btn bprim" onClick={addResume}>创建</button>
              </div>
            )}

            {resumes.length===0 ? (
              <div className="card"><div className="empty-state"><div className="eico">📄</div><div className="etxt">还没有简历版本</div></div></div>
            ) : resumes.map(rv=>{
              const isOpen=openRvs[rv.id];
              const selCount=countSelected(rv);
              const usedCount=applications.filter(a=>a.resumeVersionId===rv.id).length;
              return (
                <div className="rv-card" key={rv.id} style={{borderColor:isOpen?"var(--sgd)":"var(--bd)"}}>
                  <div className="rv-hd" onClick={()=>setOpenRvs(p=>({...p,[rv.id]:!p[rv.id]}))}>
                    <div className="rv-color" style={{background:rv.color}}/>
                    <div><div className="rv-name">{rv.name}</div><div className="rv-role">{rv.targetRole}</div></div>
                    <div className="rv-stats">
                      <span className="rv-stat">{selCount}条</span>
                      {usedCount>0&&<span className="rv-stat" style={{borderColor:"var(--sgl)",color:"var(--sgd)"}}>已投{usedCount}次</span>}
                      <span className={`rv-status ${rv.status}`}>{rv.status==="active"?"投递中":rv.status==="draft"?"草稿":"已归档"}</span>
                    </div>
                    <span className={`chev${isOpen?" open":""}`}>›</span>
                  </div>
                  {isOpen && (
                    <div className="rv-body">
                      {rv.notes&&<div style={{fontSize:11,color:"var(--md)",marginBottom:12,padding:"7px 11px",background:"var(--bg)",borderRadius:7,borderLeft:"3px solid var(--eal)"}}>{rv.notes}</div>}
                      <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",marginBottom:14,paddingBottom:12,borderBottom:"1px solid var(--bd2)"}}>
                        <span style={{fontSize:10,color:"var(--st)"}}>状态：</span>
                        <select className="status-sel" style={{width:"auto"}} value={rv.status} onChange={e=>updateRvField(rv.id,"status",e.target.value)}>
                          {["draft","active","archived"].map(s=><option key={s} value={s}>{s==="active"?"投递中":s==="draft"?"草稿":"已归档"}</option>)}
                        </select>
                        <label style={{fontSize:10,color:"var(--md)",display:"flex",alignItems:"center",gap:5,cursor:"pointer"}}>
                          <input type="checkbox" checked={rv.includeSummary||false} onChange={e=>updateRvField(rv.id,"includeSummary",e.target.checked)}/> 个人简介
                        </label>
                        <label style={{fontSize:10,color:"var(--md)",display:"flex",alignItems:"center",gap:5,cursor:"pointer"}}>
                          <input type="checkbox" checked={rv.includeEducation!==false} onChange={e=>updateRvField(rv.id,"includeEducation",e.target.checked)}/> 教育背景
                        </label>
                        <button className="btn boutl bsm" onClick={()=>duplicateRv(rv.id)}>复制版本</button>
                        <button className="btn bdang bsm" onClick={()=>deleteRv(rv.id)}>删除</button>
                      </div>

                      {/* Bullet selector — 工作经历 */}
                      <div style={{fontSize:9,letterSpacing:"1px",textTransform:"uppercase",color:"var(--st)",marginBottom:10}}>工作经历 — 点击勾选，已选条目将出现在简历中</div>
                      {pool.experiences.map(exp=>{
                        const selBullets=rv.selectedBullets?.[exp.id]||[];
                        return (
                          <div className="builder-exp" key={exp.id}>
                            <div className="builder-exp-hd">
                              <span style={{fontSize:12,fontWeight:500,color:"var(--ch)"}}>{exp.company}</span>
                              <span style={{color:"var(--st)",fontSize:10}}>·</span>
                              <span style={{fontSize:10,color:"var(--st)"}}>{exp.role} · {exp.period}</span>
                              <span style={{marginLeft:"auto",fontSize:10,color:"var(--sgd)"}}>已选{selBullets.length}/{exp.bullets.length}</span>
                            </div>
                            <div className="builder-bullets">
                              {exp.bullets.map(b=>{
                                const isSelected=selBullets.includes(b.id);
                                const customText=rv.customizedBullets?.[b.id];
                                const custKey=`${rv.id}__${b.id}`;
                                return (
                                  <div key={b.id}>
                                    <div className={`bb-row${isSelected?" selected":""}`} onClick={()=>toggleBulletInRv(rv.id,exp.id,b.id)}>
                                      <div className={`bb-check${isSelected?" on":""}`}>{isSelected?"✓":""}</div>
                                      <div className={`bb-txt${customText?" customized":""}`}>{customText||b.text}{customText&&<span style={{fontSize:9,color:"var(--eal)",marginLeft:5}}>[已定制]</span>}</div>
                                      {isSelected&&(
                                        <button className={`bb-cust-btn${customText?" active":""}`}
                                          onClick={e=>{e.stopPropagation();setRvCustomizing(p=>({...p,[custKey]:!p[custKey]}));}}>
                                          {customText?"✎已定制":"定制"}
                                        </button>
                                      )}
                                    </div>
                                    {rvCustomizing[custKey]&&isSelected&&(
                                      <CustomizeInput defaultValue={customText||b.text}
                                        onSave={(t)=>{setCustomBullet(rv.id,b.id,t);setRvCustomizing(p=>({...p,[custKey]:false}));showToast("✓ 定制已保存");}}
                                        onClear={()=>{setCustomBullet(rv.id,b.id,null);setRvCustomizing(p=>({...p,[custKey]:false}));showToast("已恢复原文");}}
                                        onClose={()=>setRvCustomizing(p=>({...p,[custKey]:false}))}
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}

                      {/* Bullet selector — 项目经历 */}
                      {(pool.projects||[]).length > 0 && (
                        <>
                          <div style={{fontSize:9,letterSpacing:"1px",textTransform:"uppercase",color:"#7A5010",marginBottom:10,marginTop:16,fontWeight:500}}>项目经历 — 点击勾选条目</div>
                          {(pool.projects||[]).map(proj=>{
                            const selBullets=rv.selectedBullets?.[proj.id]||[];
                            return (
                              <div key={proj.id} className="builder-exp" style={{borderColor:"#D4A850",background:"#FFFBF0"}}>
                                <div className="builder-exp-hd" style={{background:"#FFF3D0",borderBottomColor:"#E8CC88"}}>
                                  <span style={{fontSize:10,background:"var(--gd)",color:"white",borderRadius:4,padding:"1px 7px",fontFamily:"'IBM Plex Mono',monospace",flexShrink:0}}>项目</span>
                                  <span style={{fontSize:12,fontWeight:500,color:"#5A3A00"}}>{proj.name}</span>
                                  {proj.period&&<span style={{fontSize:10,color:"#7A5010",marginLeft:"auto"}}>{proj.period}</span>}
                                  <span style={{fontSize:10,color:"var(--gd)",marginLeft:8}}>已选{selBullets.length}/{proj.bullets.length}</span>
                                </div>
                                <div className="builder-bullets">
                                  {proj.bullets.map(b=>{
                                    const isSelected=selBullets.includes(b.id);
                                    return (
                                      <div key={b.id}
                                        className={`bb-row${isSelected?" selected":""}`}
                                        style={isSelected?{background:"#FFF3D0",borderColor:"#D4A850"}:{}}
                                        onClick={()=>toggleBulletInRv(rv.id,proj.id,b.id)}>
                                        <div className={`bb-check${isSelected?" on":""}`} style={isSelected?{background:"var(--gd)",borderColor:"var(--gd)"}:{}}>{isSelected?"✓":""}</div>
                                        <div className="bb-txt">{b.text}</div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </>
                      )}

                      <div style={{marginTop:14,display:"flex",gap:8,flexWrap:"wrap"}}>
                        <button className="btn bprim" onClick={()=>setPreviewRvId(previewRvId===rv.id?null:rv.id)}>
                          {previewRvId===rv.id?"✕ 关闭预览":"👁 预览简历效果"}
                        </button>
                        <button className="btn bearth" onClick={()=>handleExportWord(rv)}>⬇ 导出 Word (.doc)</button>
                        <button className="btn boutl" onClick={()=>{setShowAddApp(true);setNewApp(p=>({...p,resumeVersionId:rv.id}));setTab("applications");}}>
                          📤 用此版本新增投递
                        </button>
                      </div>
                      {previewRvId===rv.id&&(
                        <div style={{marginTop:16}}>
                          <div style={{fontSize:9,letterSpacing:"1px",textTransform:"uppercase",color:"var(--st)",marginBottom:8}}>简历预览（导出格式参考）</div>
                          <div className="preview-outer">
                            <div className="preview-toolbar">
                              <span style={{fontSize:10,color:"var(--st)"}}>简历预览 · Word导出后可在Word/WPS中继续调整</span>
                              <button className="btn bprim bsm" style={{marginLeft:"auto"}} onClick={()=>handleExportWord(rv)}>⬇ 导出 Word</button>
                            </div>
                            {buildPreview(rv)}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ═══ APPLICATIONS ═══ */}
        {tab==="applications" && (
          <div>
            <div className="seh">
              <h2 className="set">投递记录</h2>
              <button className="btn bprim" onClick={()=>setShowAddApp(p=>!p)}>{showAddApp?"✕ 取消":"＋ 添加投递"}</button>
            </div>

            {showAddApp && (
              <div className="form-section">
                <div className="form-section-title">新增投递记录</div>
                <div className="form-grid">
                  <div className="fl"><label>公司名称 *</label><input type="text" placeholder="快手" value={newApp.company} onChange={e=>setNewApp(p=>({...p,company:e.target.value}))}/></div>
                  <div className="fl"><label>投递岗位 *</label><input type="text" placeholder="产品运营" value={newApp.position} onChange={e=>setNewApp(p=>({...p,position:e.target.value}))}/></div>
                  <div className="fl"><label>投递平台</label><select value={newApp.platform} onChange={e=>setNewApp(p=>({...p,platform:e.target.value}))}>{PLATFORMS.map(pl=><option key={pl}>{pl}</option>)}</select></div>
                  <div className="fl"><label>使用简历版本</label>
                    <select value={newApp.resumeVersionId} onChange={e=>setNewApp(p=>({...p,resumeVersionId:e.target.value}))}>
                      <option value="">— 未指定 —</option>
                      {resumes.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="fl"><label>备注（JD链接 / 内推信息）</label><input type="text" value={newApp.notes} onChange={e=>setNewApp(p=>({...p,notes:e.target.value}))}/></div>
                <button className="btn bprim" onClick={addApplication}>确认添加</button>
              </div>
            )}

            <div className="stat-grid" style={{gridTemplateColumns:"repeat(5,1fr)"}}>
              {[["总投递",total],["回复",responded],["面试",interviews],["拒绝",rejected],["Offer",offers]].map(([l,v])=>(
                <div key={l} className="stat-box"><div className="stat-v" style={{fontSize:22}}>{v}</div><div className="stat-l">{l}</div></div>
              ))}
            </div>

            {applications.length===0 ? (
              <div className="card"><div className="empty-state"><div className="eico">📤</div><div className="etxt">还没有投递记录</div></div></div>
            ) : (
              <div className="card" style={{overflowX:"auto",padding:"14px 10px"}}>
                <table className="app-table">
                  <thead>
                    <tr><th>公司</th><th>岗位</th><th>平台</th><th>日期</th><th>简历版本</th><th>状态</th><th>备注</th><th></th></tr>
                  </thead>
                  <tbody>
                    {applications.map(app=>{
                      const rv=getRvById(app.resumeVersionId);
                      return (
                        <tr key={app.id}>
                          <td style={{fontWeight:500}}>{app.company}</td>
                          <td style={{color:"var(--md)"}}>{app.position}</td>
                          <td style={{color:"var(--st)",fontSize:10}}>{app.platform}</td>
                          <td style={{color:"var(--st)",fontSize:10,whiteSpace:"nowrap"}}>{fmtDate(app.date)}</td>
                          <td>{rv?(
                            <span className="rv-badge" onClick={()=>{setOpenRvs(p=>({...p,[rv.id]:true}));setTab("resumes");}}>
                              <span className="dot" style={{background:rv.color}}/>{rv.name}
                            </span>
                          ):(
                            <select className="status-sel" style={{fontSize:9,color:"var(--st)"}} value={app.resumeVersionId||""} onChange={e=>saveApps(applications.map(a=>a.id===app.id?{...a,resumeVersionId:e.target.value}:a))}>
                              <option value="">— 关联版本 —</option>
                              {resumes.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
                            </select>
                          )}</td>
                          <td>
                            <select className="status-sel" value={app.status} style={{color:STATUS_COLOR[app.status]||"var(--md)"}} onChange={e=>updateAppStatus(app.id,e.target.value)}>
                              {JOB_STATUSES.map(s=><option key={s}>{s}</option>)}
                            </select>
                          </td>
                          <td style={{fontSize:10,color:"var(--st)",maxWidth:110,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{app.notes}</td>
                          <td><button className="btn boutl bsm" onClick={()=>deleteApp(app.id)}>✕</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ═══ COMPANIES ═══ */}
        {tab==="companies" && (
          <div>
            <div className="seh"><h2 className="set">目标公司</h2></div>

            {/* Market banner */}
            <div className="market-banner">
              <div className="banner-date">{marketData?`分析日期：${marketData.date}`:"互联网招聘市场动态"} · AI行业分析</div>
              <div className="banner-title">{marketData?marketData.summary:"📡 点击获取今日互联网招聘动态"}</div>
              <button className="banner-refresh" onClick={fetchMarket} disabled={marketLoading}>
                {marketLoading?"获取中...":"🔄 刷新"}
              </button>
              {marketLoading && <div className="banner-loading">正在搜索今日招聘市场动态...</div>}
              {marketData?.items?.length>0 && (
                <div className="banner-items">
                  {marketData.items.slice(0,4).map((item,i)=>(
                    <div key={i} className="banner-item">
                      <strong>{item.company} · {item.role}</strong>
                      {item.signal}
                    </div>
                  ))}
                </div>
              )}
              {marketData?.tip && (
                <div style={{marginTop:10,padding:"7px 10px",background:"rgba(255,255,255,.07)",borderRadius:7,fontSize:10,color:"rgba(255,255,255,.8)",lineHeight:1.7}}>
                  💡 {marketData.tip}
                </div>
              )}
            </div>

            <div className="highlight-box" style={{fontSize:12,color:"var(--md)",lineHeight:1.75}}>
              <strong style={{color:"var(--sgd)"}}>核心竞争力：</strong>字节跳动2.5年（机审产品运营 + 创作者体验服务运营）+ 百度数字人直播脚本运营。目标岗位：<strong>产品运营 / 内容安全运营 / 创作者运营 / 平台生态运营</strong>，薪资区间 18–25k，北京优先。
            </div>

            <div className="tab-pills">
              {[["A","🎯 优先冲刺"],["B","📌 重点关注"],["C","📎 备选"]].map(([t,l])=>(
                <button key={t} className={`tab-pill${coTab===t?" active":""}`} onClick={()=>setCoTab(t)}>{l}</button>
              ))}
            </div>

            <div className="co-grid">
              {TARGET_COS.filter(c=>c.tier===coTab).map(c=>{
                const applied=applications.filter(a=>a.company===c.name);
                return (
                  <div key={c.name} className="co-card">
                    <span className={`tier-badge tier-${c.tier}`}>{c.tier==="A"?"优先冲刺":c.tier==="B"?"重点关注":"备选"}</span>
                    <div className="co-name">{c.name}</div>
                    <div className="co-role">{c.role}</div>
                    <div className="co-reason">{c.reason}</div>
                    {applied.length>0&&(
                      <div className="co-applied">已投{applied.length}次 · 最新：<span style={{color:STATUS_COLOR[applied[0].status]}}>{applied[0].status}</span></div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="card" style={{marginTop:14}}>
              <div className="ct"><span className="ico">📋</span>投递节奏建议</div>
              {[
                ["第1–2周（3月上旬）","先投A级公司，BOSS直聘+猎聘主战场，领英同步激活，目标累计≥40份"],
                ["第3–4周（3月下旬）","B级公司全面铺开，同步跟进A级回复，目标累计≥100份，每日新投5–10份"],
                ["第5–8周（4月）","进入终面阶段，精力转向面试准备，降低新投递量，重点跟进有意向的"],
                ["字节回流","离职满1年后可直投；也可通过前同事内推绕过规则（在职期间绩效B+以上）"],
                ["天津备选","快手·字节·京东均有研发中心，薪资略低但可谈；生活成本优势明显可作保底"],
              ].map(([t,d])=>(
                <div key={t} style={{marginBottom:9,paddingBottom:9,borderBottom:"1px dashed var(--bd2)"}}>
                  <div style={{fontSize:11,fontWeight:500,color:"var(--sgd)",marginBottom:2}}>{t}</div>
                  <div style={{fontSize:11,color:"var(--md)",lineHeight:1.6}}>{d}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══ PHRASES ═══ */}
        {tab==="phrases" && (
          <div>
            <div className="seh">
              <h2 className="set">话术语料库</h2>
              <button className="btn bprim" onClick={()=>setShowAddPhrase(p=>!p)}>{showAddPhrase?"✕ 取消":"＋ 新增话术"}</button>
            </div>
            <div className="highlight-box" style={{fontSize:12,color:"var(--md)",lineHeight:1.75}}>
              💬 面试高频场景的固定话术，支持编辑和新增。每次面试前过一遍，保持表达连贯自然。
            </div>

            {showAddPhrase && (
              <div className="form-section">
                <div className="form-section-title">新增话术</div>
                <div className="form-grid">
                  <div className="fl"><label>分类（如：期望薪资 / 离职原因）*</label><input type="text" value={newPhrase.category} onChange={e=>setNewPhrase(p=>({...p,category:e.target.value}))}/></div>
                  <div className="fl"><label>标题（版本名称）</label><input type="text" placeholder="如：积极定性版" value={newPhrase.title} onChange={e=>setNewPhrase(p=>({...p,title:e.target.value}))}/></div>
                </div>
                <div className="fl"><label>话术内容 *</label><textarea rows={4} value={newPhrase.content} onChange={e=>setNewPhrase(p=>({...p,content:e.target.value}))}/></div>
                <button className="btn bprim" onClick={addPhrase}>添加</button>
              </div>
            )}

            {getPhraseCategories().map(cat=>(
              <div key={cat}>
                <div className="phrase-cat">{cat}</div>
                {phrases.filter(p=>p.category===cat).map(ph=>{
                  const isEditing=phraseEditing[ph.id];
                  return (
                    <div className="phrase-card" key={ph.id}>
                      <div className="phrase-title">
                        <span>{ph.title}</span>
                        <div style={{display:"flex",gap:6}}>
                          {!isEditing ? (
                            <>
                              <button className="btn boutl bsm" onClick={()=>{setPhraseEditing(p=>({...p,[ph.id]:true}));setPhraseEditTexts(p=>({...p,[ph.id]:ph.content}));}}>✎ 编辑</button>
                              <button className="btn boutl bsm" onClick={()=>{navigator.clipboard?.writeText(ph.content);showToast("✓ 已复制到剪贴板");}}>复制</button>
                              <button className="btn bdang bsm" onClick={()=>deletePhrase(ph.id)}>删除</button>
                            </>
                          ) : (
                            <>
                              <button className="btn bprim bsm" onClick={()=>{savePhrase(ph.id,"content",phraseEditTexts[ph.id]??ph.content);setPhraseEditing(p=>({...p,[ph.id]:false}));showToast("✓ 已保存");}}>✓ 保存</button>
                              <button className="btn boutl bsm" onClick={()=>setPhraseEditing(p=>({...p,[ph.id]:false}))}>取消</button>
                            </>
                          )}
                        </div>
                      </div>
                      {!isEditing ? (
                        <div className="phrase-body">{ph.content}</div>
                      ) : (
                        <textarea className="phrase-edit" rows={5} value={phraseEditTexts[ph.id]??ph.content}
                          onChange={e=>setPhraseEditTexts(p=>({...p,[ph.id]:e.target.value}))}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
      {toast&&<div className="toast">{toast}</div>}
    </>
  );
}

// ── Sub components ──────────────────────────────────────────────────────────
function BulletAdder({onAdd, amber=false}) {
  const [text,setText]=useState("");
  const [show,setShow]=useState(false);
  const borderC = amber ? "#D4A850" : "var(--bdd)";
  const hoverC = amber ? "#B8972A" : "var(--sgd)";
  if(!show) return (
    <button style={{marginTop:7,background:"none",border:`1px dashed ${borderC}`,borderRadius:20,padding:"3px 12px",fontSize:10,color:"var(--st)",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",transition:"all .15s"}}
      onClick={()=>setShow(true)}
      onMouseEnter={e=>{e.target.style.borderColor=hoverC;e.target.style.color=hoverC;}}
      onMouseLeave={e=>{e.target.style.borderColor=borderC;e.target.style.color="var(--st)";}}>
      ＋ 添加条目
    </button>
  );
  return (
    <div style={{display:"flex",gap:7,marginTop:8,alignItems:"flex-start"}}>
      <textarea style={{flex:1,background:"var(--sf2)",border:`1px solid ${amber?"#D4A850":"var(--sg)"}`,borderRadius:7,padding:"6px 9px",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"var(--ch)",outline:"none",resize:"none",minHeight:50}} placeholder="输入经历条目，包含关键动作+数据结果…" rows={2} autoFocus value={text} onChange={e=>setText(e.target.value)}
        onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();onAdd(text);setText("");setShow(false);}if(e.key==="Escape"){setShow(false);setText("");}}}
      />
      <div style={{display:"flex",flexDirection:"column",gap:4}}>
        <button className="btn bsm" style={{background:amber?"var(--gd)":"var(--sgd)",color:"white",border:"none"}} onClick={()=>{onAdd(text);setText("");setShow(false);}}>添加</button>
        <button className="btn boutl bsm" onClick={()=>{setShow(false);setText("");}}>取消</button>
      </div>
    </div>
  );
}

function SkillAdder({onAdd}) {
  const [text,setText]=useState("");
  const [show,setShow]=useState(false);
  if(!show) return (
    <button style={{marginTop:6,background:"none",border:"1px dashed var(--bdd)",borderRadius:20,padding:"3px 11px",fontSize:10,color:"var(--st)",cursor:"pointer",fontFamily:"'IBM Plex Mono',monospace",transition:"all .15s"}}
      onClick={()=>setShow(true)}
      onMouseEnter={e=>{e.target.style.borderColor="var(--sgl)";e.target.style.color="var(--sgd)";}}
      onMouseLeave={e=>{e.target.style.borderColor="var(--bdd)";e.target.style.color="var(--st)";}}>
      ＋ 添加
    </button>
  );
  return (
    <div style={{display:"flex",gap:7,marginTop:7,alignItems:"center"}}>
      <input type="text" style={{flex:1,padding:"5px 10px",fontSize:11}} placeholder="输入技能…" autoFocus value={text} onChange={e=>setText(e.target.value)}
        onKeyDown={e=>{if(e.key==="Enter"){onAdd(text);setText("");setShow(false);}if(e.key==="Escape"){setShow(false);setText("");}}}
      />
      <button className="btn bprim bsm" onClick={()=>{onAdd(text);setText("");setShow(false);}}>添加</button>
      <button className="btn boutl bsm" onClick={()=>{setShow(false);setText("");}}>取消</button>
    </div>
  );
}

function CustomizeInput({defaultValue,onSave,onClear,onClose}) {
  const [val,setVal]=useState(defaultValue);
  return (
    <div style={{marginLeft:24,marginBottom:6,padding:"9px 10px",background:"#FBF5EE",border:"1px solid var(--eal)",borderRadius:8,display:"flex",flexDirection:"column",gap:7}}>
      <div style={{fontSize:9,letterSpacing:"1px",textTransform:"uppercase",color:"var(--ea)"}}>定制此条目（仅此版本生效）</div>
      <textarea rows={2} autoFocus style={{background:"white",border:"1px solid var(--eal)",borderRadius:6,padding:"6px 9px",fontFamily:"'IBM Plex Mono',monospace",fontSize:11,color:"var(--ch)",outline:"none",resize:"none"}} value={val} onChange={e=>setVal(e.target.value)}/>
      <div style={{display:"flex",gap:6}}>
        <button className="btn bearth bsm" onClick={()=>onSave(val)}>✓ 保存</button>
        <button className="btn boutl bsm" onClick={onClear}>恢复原文</button>
        <button className="btn boutl bsm" onClick={onClose}>取消</button>
      </div>
    </div>
  );
}
