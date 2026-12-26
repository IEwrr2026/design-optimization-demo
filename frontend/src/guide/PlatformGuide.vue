<template>
  <div ref="top" class="platform-guide">
    <header>
      <h1>平台说明<span>设计制造协同优化平台 · 用户手册</span></h1>
      <nav aria-label="手册目录">
        <button @click="scrollToSection(about)">平台定位</button>
        <button @click="scrollToSection(core)">主要功能</button>
        <button @click="scrollToSection(how)">基本操作</button>
      </nav>
    </header>

    <section ref="about">
      <h2>一、平台能帮谁完成什么工作？</h2>
      <p>平台面向航空装备线缆与液压管路的设计、制造和审批人员。当缩短管路与预留装配空间等要求相互制约时，各专业可以在同一项任务中提出要求、比较设计方案，并记录验证与审批结论。</p>
      <div class="roles">
        <div>
          <strong>任务负责人</strong>
          <p>确定设计对象与分工，汇总专业要求，组织求解并选出方案。</p>
          <button @click="selectSection(0)">如何发起任务</button>
        </div>
        <div>
          <strong>结构、布局、气动、液压工程师</strong>
          <p>分别提出结构安全、空间干涉、外形包络和管路性能要求。</p>
          <button @click="selectSection(2)">如何提交专业要求</button>
        </div>
        <div>
          <strong>制造工程师</strong>
          <p>提出加工和装配限制，在验证阶段检查方案并记录结论。</p>
          <button @click="selectSection(6)">如何提交验证结论</button>
        </div>
        <div>
          <strong>审批领导</strong>
          <p>复核设计方案与验证意见，决定通过或退回修改。</p>
          <button @click="selectSection(6, 1)">如何审批方案</button>
        </div>
      </div>
    </section>

    <section ref="core">
      <h2>二、三个功能模块怎样配合？</h2>
      <div class="chain">
        <div class="module">
          <b>01　协同机制生成</b>
          <h3>谁参与，按什么顺序做？</h3>
          <p>负责人选定待优化的管段和流程模板，为各专业分配处理人。平台按流程把任务交给下一位处理人。</p>
          <div class="out"><span>得到</span>一项有分工和处理顺序的任务</div>
        </div>
        <div class="module">
          <b>02　目标约束选择</b>
          <h3>要改善什么，哪些条件必须满足？</h3>
          <p>平台按专业推荐目标和约束。以液压管路为例，尽量降低应力是目标，应力不得超过许用值是硬约束。</p>
          <div class="out"><span>得到</span>各专业确认的目标、约束及限值</div>
        </div>
        <div class="module">
          <b>03　模型解耦求解</b>
          <h3>哪些参数能调整，怎样选方案？</h3>
          <p>负责人核对要求，检查冲突，将任务拆为弯管优化和管路布局。以弯管为例，选取长度、角度等变量求解，再比较各方案的预测应力。</p>
          <div class="out"><span>得到</span>供验证和审批的方案与报告</div>
        </div>
      </div>
    </section>

    <section ref="how">
      <h2>三、基本操作</h2>
      <p>从综合首页点「进入设计制造协同优化平台」。任务负责人可从「协同机制生成」发起任务。已有待办的用户从「首页（任务看板）」进入处置。</p>
      <div class="overview-heading row">
        <h3>操作概览</h3>
        <span class="meta">点击环节名称，查看对应的分步图解。</span>
      </div>
      <table class="overview" aria-label="各环节的主要操作与后续流程">
        <thead>
          <tr><th scope="col">操作环节</th><th scope="col">操作人员</th><th scope="col">主要操作</th><th scope="col">下一步</th></tr>
        </thead>
        <tbody>
          <tr v-for="(item, n) in sections" :key="item.title">
            <th scope="row">
              <button @click="selectSection(n)">{{ String(n + 1).padStart(2, '0') }}　{{ item.title }}</button>
            </th>
            <td>{{ item.role }}</td>
            <td>{{ item.actions }}</td>
            <td>{{ item.handoff }}</td>
          </tr>
        </tbody>
      </table>
      <h3>分步图解</h3>
      <div class="help">
        <strong>如何看图</strong>　选择下方步骤，橙框会标出对应位置。点击截图可放大。
        <details>
          <summary>怎样用一个浏览器体验不同角色？</summary>
          <p>用 <code>admin</code> 登录可按当前节点连续体验。分角色操作时，在同一浏览器、同一网址从右上角退出登录，再换下一个账号。各演示账号密码均为 <code>demo123</code>。</p>
          <p>负责人 <code>owner</code>　结构 <code>structure</code>　布局 <code>layout</code>　气动 <code>aero</code>　液压 <code>hydraulic</code>　制造 <code>manufacturing</code>　审批 <code>leader</code></p>
        </details>
      </div>

      <div ref="manual" class="manual">
        <div class="index" role="group" aria-label="操作目录">
          <button v-for="(item, n) in sections" :key="item.title"
            :aria-pressed="sectionIndex === n" @click="selectSection(n)">
            <i>{{ String(n + 1).padStart(2, '0') }}</i>{{ item.title }}
          </button>
        </div>
        <div ref="panel" class="panel">
          <div class="row">
            <h3>{{ section.title }}</h3>
            <span class="meta">{{ section.role }}　|　{{ section.menu }}</span>
          </div>
          <p>{{ section.goal }}</p>
          <div class="steps" role="group" aria-label="分步操作">
            <button v-for="(item, n) in section.steps" :key="item.label"
              :aria-pressed="stepIndex === n" @click="stepIndex = n">
              {{ n + 1 }}　{{ item.label }}
            </button>
          </div>
          <p class="desc" aria-live="polite">{{ step.instruction }}</p>
          <div class="wrap">
            <button class="shot" aria-label="放大当前截图" @click="openImage">
              <img :src="imageUrl" :alt="caption" />
              <em :style="highlight" aria-hidden="true"></em>
            </button>
          </div>
          <div class="next">{{ section.result }}</div>
          <div class="row">
            <div class="return-links">
              <button @click="scrollToSection(how)">返回操作概览 ↑</button>
              <button @click="scrollToSection(top)">返回顶部 ↑</button>
            </div>
            <div class="pager">
              <button :disabled="sectionIndex === 0 && stepIndex === 0" @click="move(-1)">上一步</button>
              <button :disabled="sectionIndex === sections.length - 1 && stepIndex === section.steps.length - 1" @click="move(1)">下一步</button>
            </div>
          </div>
        </div>
      </div>
      <footer>操作记录仅保存在当前浏览器中。优化结果来自预计算样例，仿真数据来自历史任务。修改参数不会触发新的工程计算。</footer>
    </section>

    <dialog ref="zoom" :aria-label="caption" @click.self="zoom.close()">
      <div class="row"><strong>{{ caption }}</strong><button @click="zoom.close()">关闭 ×</button></div>
      <button class="shot" aria-label="关闭大图" @click="zoom.close()">
        <img :src="imageUrl" :alt="caption" />
        <em ref="marker" :style="highlight" aria-hidden="true"></em>
      </button>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import sections from './sections.json'

defineOptions({ name: 'PlatformGuide' })

const screens = import.meta.glob('./screens/*.jpg', { eager: true, import: 'default' })
const top = ref(null)
const about = ref(null)
const core = ref(null)
const how = ref(null)
const manual = ref(null)
const panel = ref(null)
const zoom = ref(null)
const marker = ref(null)
const sectionIndex = ref(0)
const stepIndex = ref(0)
const section = computed(() => sections[sectionIndex.value])
const step = computed(() => section.value.steps[stepIndex.value])
const imageUrl = computed(() => screens['./screens/' + step.value.image + '.jpg'])
const caption = computed(() => section.value.title + ' · ' + step.value.label)
const highlight = computed(() => {
  // Percentages are relative to the original screenshot at any display size.
  const [left, top, width, height] = step.value.focus
  return { left: left + '%', top: top + '%', width: width + '%', height: height + '%' }
})

function scrollToSection(element) {
  // Keep the hash router on /guide when following the manual's links.
  nextTick(() => element.scrollIntoView({ block: 'start' }))
}

function selectSection(index, firstStep = 0) {
  sectionIndex.value = index
  stepIndex.value = firstStep
  scrollToSection(manual.value)
}

function move(direction) {
  const next = stepIndex.value + direction
  if (next < 0) {
    const previous = sectionIndex.value - 1
    selectSection(previous, sections[previous].steps.length - 1)
  } else if (next === section.value.steps.length) {
    selectSection(sectionIndex.value + 1)
  } else {
    stepIndex.value = next
    scrollToSection(panel.value)
  }
}

function openImage() {
  zoom.value.showModal()
  marker.value.scrollIntoView({ block: 'center', inline: 'center' })
}
</script>

<style scoped>
.platform-guide {
  container-type: inline-size;
  max-width: 1250px;
  margin: auto;
  padding: 16px 20px 32px;
  color: var(--el-text-color-primary);
  font: 15px/1.65 "Microsoft YaHei", "PingFang SC", sans-serif;
  --link: var(--el-color-primary-dark-2);
  --line: var(--el-border-color-light);
  --pale: var(--el-fill-color-lighter);
}
h1, h2, h3, p { margin: 0; }
button, summary { cursor: pointer; font: inherit; color: var(--link); }
button { background: none; border: 0; padding: 0; }
button:hover { text-decoration: underline; }
button:focus-visible, summary:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }
button:disabled { opacity: .45; cursor: default; text-decoration: none; }
header, section {
  background: var(--el-bg-color);
  border: 1px solid var(--line);
  border-radius: 5px;
  padding: 19px 24px;
  margin-bottom: 14px;
}
section, .manual, .panel { scroll-margin-top: 14px; }
header, .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
header { padding: 12px 24px; }
h1 { font-size: 20px; }
h1 span { font-size: 14px; font-weight: 400; color: var(--el-text-color-regular); border-left: 1px solid var(--line); margin-left: 14px; padding-left: 14px; }
nav button { margin-right: 18px; font-size: 14px; }
h2 { font-size: 18px; line-height: 1.25; border-left: 4px solid var(--el-color-primary); padding-left: 11px; margin: 1px 0 13px; }
h3 { font-size: 17px; }
p, details, footer, .meta, .out span { color: var(--el-text-color-regular); }
.roles { display: grid; grid-template-columns: repeat(4,1fr); margin-top: 16px; border-top: 1px solid var(--line); padding-top: 14px; }
.roles div, .module { display: flex; flex-direction: column; }
.roles div { padding: 0 18px; border-left: 1px solid var(--line); }
.roles div:first-child { padding-left: 0; border: 0; }
.roles div:last-child { padding-right: 0; }
.roles p { font-size: 14px; margin: 4px 0; }
.roles button { font-size: 14px; align-self: start; margin-top: auto; }
.roles button::after { content: ' ›'; }
.chain { display: grid; grid-template-columns: repeat(3,1fr); gap: 29px; }
.module { position: relative; padding: 13px 15px; background: var(--pale); border: 1px solid var(--line); border-radius: 4px; }
.module + .module::before { content: '→'; position: absolute; top: 42%; left: -26px; font-size: 21px; color: var(--el-color-primary); }
.module p { font-size: 14px; margin: 5px 0 10px; }
.module b { color: var(--link); font-size: 14px; }
.module h3 { margin-top: 2px; }
.out { font-size: 14px; border-top: 1px solid var(--line); padding-top: 8px; margin-top: auto; }
.out span { margin-right: 10px; }
details { margin-top: 7px; }
code { font: 14px Consolas, monospace; background: var(--el-color-primary-light-9); padding: 1px 4px; border-radius: 3px; }
.overview-heading { margin: 17px 0 8px; }
.overview { width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.65; margin-bottom: 20px; }
.overview th, .overview td { padding: 10px 12px; text-align: left; border: 1px solid var(--line); }
.overview thead { background: var(--pale); }
.overview th:first-child { width: 156px; }
.overview th:nth-child(2) { width: 126px; }
.overview th:last-child { width: 22%; }
.overview tbody th { font-weight: 500; }
.overview tbody tr:hover { background: var(--pale); }
.overview td:last-child { color: var(--el-text-color-regular); }
.return-links { display: flex; gap: 16px; font-size: 14px; }
.help { background: var(--pale); padding: 10px 15px; font-size: 14px; margin: 12px 0 17px; border-radius: 4px; }
.manual { display: grid; grid-template-columns: 200px minmax(0,1fr); gap: 22px; }
.index { border-right: 1px solid var(--line); padding-right: 12px; }
.index button { display: block; text-align: left; width: 100%; font-size: 14px; padding: 10px 9px; color: inherit; border-radius: 4px; margin-bottom: 4px; }
.index i { font-style: normal; font-size: 13px; color: var(--link); margin-right: 10px; }
.index [aria-pressed=true], .index button:hover { color: var(--link); font-weight: 600; background: var(--el-color-primary-light-9); text-decoration: none; }
.meta, footer { font-size: 13px; }
.panel p { margin-top: 4px; }
.steps { display: flex; gap: 7px; flex-wrap: wrap; margin: 14px 0 9px; }
.steps button, .pager button { padding: 5px 12px; border: 1px solid var(--el-border-color); border-radius: 4px; font-size: 14px; color: inherit; }
.steps [aria-pressed=true] { background: var(--link); color: #fff; border-color: var(--link); }
.desc { min-height: 50px; }
.wrap { text-align: center; background: var(--pale); padding: 10px 0; border: 1px solid var(--line); border-radius: 4px; margin: 6px 0; }
.shot { display: inline-block; max-width: 100%; position: relative; vertical-align: middle; line-height: 0; cursor: zoom-in; }
img { display: block; max-width: 100%; height: auto; }
em { position: absolute; border: 2px solid #e37715; border-radius: 4px; pointer-events: none; box-shadow: 0 0 0 1px #ffffffc9,inset 0 0 0 1px #ffffffb0; }
.next { padding: 9px 13px; background: var(--el-color-primary-light-9); border-radius: 4px; margin: 14px 0; font-size: 14px; }
.pager button { margin-left: 5px; color: var(--link); }
footer { margin-top: 14px; }
dialog { max-width: 98vw; padding: 12px; border: none; border-radius: 6px; color: inherit; background: var(--el-bg-color); }
dialog::backdrop { background: #172b45b5; }
dialog img { max-width: none; }
dialog .row { position: sticky; left: 0; top: 0; z-index: 2; background: var(--el-bg-color); padding: 3px 6px 10px; }
dialog .shot { width: max-content; max-width: none; cursor: zoom-out; }
@container (max-width: 940px) {
  .overview, .overview tbody { display: block; }
  .overview thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .overview tbody tr { display: grid; grid-template-columns: auto 1fr; gap: 5px 10px; padding: 12px 0; border-top: 1px solid var(--line); }
  .overview tbody th:first-child, .overview td { width: auto; padding: 0; border: 0; }
  .overview tbody th { font-weight: 600; }
  .overview td:nth-child(2) { text-align: right; font-size: 13px; color: var(--el-text-color-regular); }
  .overview td:nth-child(n+3) { grid-column: 1 / -1; }
  .overview td:last-child::before { content: '下一步　'; font-weight: 600; }
  .roles { grid-template-columns: 1fr 1fr; gap: 14px; }
  .roles div:nth-child(odd) { padding: 0; border: 0; }
  .manual { display: block; }
  .index { display: flex; flex-wrap: wrap; border: 0; margin: 10px 0; padding: 0; }
  .index button { width: auto; }
  .chain { gap: 15px; }
  .module + .module::before { display: none; }
}
@media (max-width: 780px) {
  .platform-guide { padding: 8px; }
}
@container (max-width: 740px) {
  header, section { padding: 14px; }
  .chain { grid-template-columns: 1fr; gap: 8px; }
  .roles div { padding: 0 0 0 9px; }
  .roles { gap: 10px; }
  h1 span { display: block; border: 0; margin: 0; padding: 0; }
  nav button { margin-right: 9px; }
  .index button { font-size: 13px; padding: 6px 7px; }
  .index i { margin-right: 4px; }
  .steps button { padding: 4px 8px; }
  .row { gap: 6px; }
  .meta { font-size: 12px; }
  .desc { min-height: 0; }
}
</style>
