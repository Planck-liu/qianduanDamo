<template>
  <div class="app-container">
    <!-- 顶部标题栏 -->
    <header class="app-header">
      <el-icon :size="24"><MagicStick /></el-icon>
      <h1>美妆内容生成后台</h1>
      <span class="header-sub">Beauty Content Generator</span>
    </header>

    <!-- 主体区域 -->
    <main class="app-main">
      <!-- 左侧：信息填写区 -->
      <section class="form-panel">
        <div class="panel-title">
          <el-icon><EditPen /></el-icon>
          <span>信息填写</span>
        </div>

        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-position="top"
          class="product-form"
        >
          <el-form-item label="产品名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入产品名称，如：玻尿酸精华液"
              clearable
            />
          </el-form-item>

          <el-form-item label="核心成分" prop="ingredients">
            <el-input
              v-model="formData.ingredients"
              type="textarea"
              :rows="3"
              placeholder="请输入核心成分，如：透明质酸、烟酰胺、维C衍生物"
            />
          </el-form-item>

          <el-form-item label="主打功效" prop="efficacy">
            <el-input
              v-model="formData.efficacy"
              type="textarea"
              :rows="3"
              placeholder="请输入主打功效，如：深层补水、提亮肤色、抗皱紧致"
            />
          </el-form-item>

          <el-form-item label="目标市场" prop="market">
            <el-select
              v-model="formData.market"
              placeholder="请选择目标市场"
              style="width: 100%"
            >
              <el-option label="🇪🇺 欧盟" value="欧盟" />
              <el-option label="🇺🇸 美国" value="美国" />
              <el-option label="🇹🇭 泰国" value="泰国" />
            </el-select>
          </el-form-item>

          <el-form-item label="目标平台" prop="platforms">
            <el-checkbox-group v-model="formData.platforms">
              <el-checkbox label="亚马逊" />
              <el-checkbox label="国际站" />
              <el-checkbox label="TikTok" />
            </el-checkbox-group>
          </el-form-item>
        </el-form>
      </section>

      <!-- 右侧：结果展示区 -->
      <section class="result-panel" v-loading="isGenerating" element-loading-text="正在生成文案...">
        <div class="panel-title">
          <el-icon><Document /></el-icon>
          <span>生成结果</span>
        </div>

        <!-- 无结果时的占位 -->
        <div v-if="!hasResults && !isGenerating" class="empty-state">
          <el-empty description="填写左侧信息后点击「生成」按钮" :image-size="120" />
        </div>

        <!-- 有结果时显示标签页 -->
        <el-tabs v-if="hasResults" v-model="activeTab" type="card" class="result-tabs">
          <el-tab-pane
            v-for="platform in formData.platforms"
            :key="platform"
            :label="platformLabel(platform)"
            :name="platform"
          >
            <el-card class="result-card" shadow="hover">
              <template #header>
                <div class="card-header">
                  <span class="card-platform">{{ platform }} 文案</span>
                  <el-button
                    type="primary"
                    size="small"
                    :icon="CopyDocument"
                    @click="copyContent(platform)"
                  >
                    一键复制
                  </el-button>
                </div>
              </template>

              <div class="result-content">
                <template v-for="(line, lineIdx) in getResultLines(platform)" :key="lineIdx">
                  <p class="content-line">
                    <template v-for="(seg, segIdx) in detectViolationsForLine(line)" :key="segIdx">
                      <el-tooltip
                        v-if="seg.isViolation"
                        :content="seg.suggestion"
                        placement="top"
                        effect="dark"
                      >
                        <span class="violation-text">{{ seg.text }}</span>
                      </el-tooltip>
                      <span v-else>{{ seg.text }}</span>
                    </template>
                  </p>
                </template>
              </div>
            </el-card>
          </el-tab-pane>
        </el-tabs>
      </section>
    </main>

    <!-- 底部操作栏 -->
    <footer class="app-footer">
      <el-button
        type="primary"
        size="large"
        :icon="Promotion"
        :loading="isGenerating"
        @click="handleGenerate"
      >
        {{ isGenerating ? '生成中...' : '生成' }}
      </el-button>
      <el-button size="large" :icon="RefreshLeft" @click="handleReset">
        重置
      </el-button>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElNotification } from 'element-plus'
import { detectViolations, generateContent } from './mock/data.js'

// ==================== 表单相关 ====================
const formRef = ref(null)

const formData = reactive({
  name: '',
  ingredients: '',
  efficacy: '',
  market: '',
  platforms: [],
})

const formRules = {
  name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
  ingredients: [{ required: true, message: '请输入核心成分', trigger: 'blur' }],
  efficacy: [{ required: true, message: '请输入主打功效', trigger: 'blur' }],
  market: [{ required: true, message: '请选择目标市场', trigger: 'change' }],
  platforms: [
    { type: 'array', required: true, min: 1, message: '请至少选择一个目标平台', trigger: 'change' },
  ],
}

// ==================== 结果相关 ====================
const isGenerating = ref(false)
const activeTab = ref('')
const generatedResults = ref({})

const hasResults = computed(() => Object.keys(generatedResults.value).length > 0)

function platformLabel(platform) {
  const icons = { 亚马逊: '🛒', 国际站: '🌐', TikTok: '📱' }
  return `${icons[platform] || ''} ${platform}`
}

function getResultLines(platform) {
  const content = generatedResults.value[platform] || ''
  return content.split('\n')
}

function detectViolationsForLine(line) {
  if (!formData.market) return [{ text: line, isViolation: false, suggestion: '' }]
  return detectViolations(line, formData.market)
}

async function handleGenerate() {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch {
    ElMessage.warning('请完善必填信息后再生成')
    return
  }

  isGenerating.value = true
  generatedResults.value = {}

  // 模拟 2 秒后端处理
  await new Promise((resolve) => setTimeout(resolve, 2000))

  const results = {}
  for (const platform of formData.platforms) {
    results[platform] = generateContent(
      {
        name: formData.name,
        ingredients: formData.ingredients,
        efficacy: formData.efficacy,
      },
      platform
    )
  }

  generatedResults.value = results
  activeTab.value = formData.platforms[0] || ''
  isGenerating.value = false

  // 统计违规词
  let violationCount = 0
  for (const platform of formData.platforms) {
    const lines = results[platform].split('\n')
    for (const line of lines) {
      const segs = detectViolations(line, formData.market)
      violationCount += segs.filter((s) => s.isViolation).length
    }
  }

  if (violationCount > 0) {
    ElNotification({
      title: '合规提醒',
      message: `检测到 ${violationCount} 处可能违反「${formData.market}」市场规范的用词（已红色标注），请留意修改建议。`,
      type: 'warning',
      duration: 5000,
    })
  } else {
    ElMessage.success('文案生成完毕，未发现违规词')
  }
}

async function copyContent(platform) {
  const content = generatedResults.value[platform] || ''
  try {
    await navigator.clipboard.writeText(content)
    ElMessage.success(`「${platform}」文案已复制到剪贴板`)
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = content
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    ElMessage.success(`「${platform}」文案已复制到剪贴板`)
  }
}

function handleReset() {
  formRef.value?.resetFields()
  formData.market = ''
  formData.platforms = []
  generatedResults.value = {}
  activeTab.value = ''
  isGenerating.value = false
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  background: linear-gradient(135deg, #f5f0ff 0%, #f0f5ff 50%, #fff0f5 100%);
  min-height: 100vh;
}

#app {
  min-height: 100vh;
}
</style>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px 24px;
}

.app-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 24px 0 16px;
  border-bottom: 1px solid #e8e0f0;
  margin-bottom: 20px;
}

.app-header h1 {
  font-size: 22px;
  font-weight: 700;
  color: #3d2e5c;
  letter-spacing: 1px;
}

.header-sub {
  font-size: 13px;
  color: #a093b5;
  font-style: italic;
  margin-left: 8px;
}

.app-main {
  flex: 1;
  display: flex;
  gap: 24px;
  min-height: 0;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #3d2e5c;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 2px solid #e8e0f0;
}

.panel-title .el-icon {
  color: #7c5cbf;
}

.form-panel {
  width: 420px;
  flex-shrink: 0;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(61, 46, 92, 0.06);
}

.product-form .el-form-item {
  margin-bottom: 18px;
}

.result-panel {
  flex: 1;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(61, 46, 92, 0.06);
  min-height: 400px;
  position: relative;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 350px;
}

.result-tabs {
  margin-top: 4px;
}

.result-card {
  border-radius: 10px;
  border: 1px solid #f0e8ff;
}

.result-card :deep(.el-card__header) {
  background: #faf8ff;
  border-bottom: 1px solid #f0e8ff;
  padding: 14px 20px;
  border-radius: 10px 10px 0 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-platform {
  font-weight: 600;
  color: #3d2e5c;
  font-size: 15px;
}

.result-content {
  padding: 8px 0;
  line-height: 1.9;
  font-size: 14px;
  color: #333;
  white-space: pre-wrap;
  word-break: break-word;
}

.content-line {
  margin: 0;
  min-height: 1.9em;
}

.violation-text {
  color: #e53e3e;
  background: #fff5f5;
  border-bottom: 2px dashed #fc8181;
  cursor: pointer;
  padding: 0 2px;
  border-radius: 2px;
  transition: all 0.2s;
}

.violation-text:hover {
  background: #fed7d7;
  color: #c53030;
}

.app-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 24px;
  padding: 20px 0 0;
}

.app-footer .el-button--large {
  min-width: 140px;
  border-radius: 10px;
  font-weight: 600;
  letter-spacing: 1px;
}

@media (max-width: 1100px) {
  .app-main {
    flex-direction: column;
  }
  .form-panel {
    width: 100%;
  }
}
</style>
