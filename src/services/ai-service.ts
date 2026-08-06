/**
 * AI 写作助手服务
 * 支持 OpenAI / Anthropic / Ollama 等 Provider
 */
import { t, useI18nStore } from '../i18n'

export type AIProviderType = 'openai' | 'anthropic' | 'ollama'

export interface AIProviderConfig {
  type: AIProviderType
  apiKey?: string
  baseURL?: string
  model: string
}

export interface AICompletionRequest {
  prompt: string
  context?: string
  maxTokens?: number
}

export interface AIRewriteRequest {
  text: string
  instruction: 'rewrite' | 'summarize' | 'polish' | 'translate'
  language?: string
}

/**
 * AI 服务 - 统一的 AI 写作助手接口
 */
export const aiService = {
  _config: {
    type: 'ollama' as AIProviderType,
    model: 'llama3',
    baseURL: 'http://localhost:11434'
  },

  /**
   * 配置 AI Provider
   */
  configure(config: Partial<AIProviderConfig>): void {
    Object.assign(this._config, config)
  },

  /**
   * 获取当前配置
   */
  getConfig(): AIProviderConfig {
    return { ...this._config }
  },

  /**
   * AI 补全 / 生成
   */
  async complete(request: AICompletionRequest): Promise<string> {
    const { type, baseURL, model } = this._config
    const apiKey = (this._config as AIProviderConfig).apiKey

    try {
      if (type === 'ollama') {
        const response = await fetch(`${baseURL}/api/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            prompt: request.context
              ? `Context:\n${request.context}\n\nTask: ${request.prompt}`
              : request.prompt,
            stream: false,
            options: { num_predict: request.maxTokens ?? 500 }
          })
        })

        const data = await response.json()
        return data.response || ''
      }

      if (type === 'openai') {
        const response = await fetch(`${baseURL || 'https://api.openai.com/v1'}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: model || 'gpt-4o-mini',
            messages: [
              { role: 'system', content: 'You are a helpful writing assistant.' },
              { role: 'user', content: request.context ? `${request.context}\n\n${request.prompt}` : request.prompt }
            ],
            max_tokens: request.maxTokens ?? 500
          })
        })

        const data = await response.json()
        return data.choices?.[0]?.message?.content || ''
      }

      return '[AI Service] Provider not fully implemented'
    } catch (err) {
      console.error('[AIService] Error:', err)
      return `[Error: ${err}]`
    }
  },

  /**
   * AI 改写
   */
  async rewrite(request: AIRewriteRequest): Promise<string> {
    // 翻译目标语言默认跟随界面语言
    const targetLang = useI18nStore.getState().language
    const instructions: Record<string, string> = {
      rewrite: t('ai.rewrite'),
      summarize: t('ai.summarize'),
      polish: t('ai.polish'),
      translate: t('ai.translate', {
        language:
          request.language ||
          (targetLang === 'zh' ? t('common.chinese') : targetLang === 'ja' ? t('common.japanese') : t('common.english'))
      })
    }

    const instruction = instructions[request.instruction] || instructions.rewrite
    return await this.complete({
      prompt: `${instruction}\n\n${request.text}`,
      maxTokens: 1000
    })
  }
}
