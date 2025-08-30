import { getConfig } from './config.js';

class QwenAPI {
    constructor() {
        this.config = null;
        this.conversationHistory = new Map(); // 存储每个会话的对话历史
        this.initialized = false;
    }

    /**
     * 初始化API配置
     */
    async initialize() {
        if (this.initialized) {
            return true;
        }
        
        try {
            this.config = await getConfig();
            if (!this.config) {
                console.error('API配置初始化失败');
                return false;
            }
            this.initialized = true;
            return true;
        } catch (error) {
            console.error('初始化API配置失败:', error);
            return false;
        }
    }

    /**
     * 调用通义千问API
     */
    async callAPI(messages, characterId = null) {
        // 确保已初始化
        if (!this.initialized) {
            const initialized = await this.initialize();
            if (!initialized) {
                return {
                    success: false,
                    error: 'API未正确配置'
                };
            }
        }
        
        const url = `${this.config.baseUrl}/chat/completions`;
        
        // 为不同角色添加系统提示
        const systemMessage = this.getSystemPrompt(characterId);
        const fullMessages = systemMessage ? [systemMessage, ...messages] : messages;

        const requestBody = {
            model: this.config.model,
            messages: fullMessages,
            max_tokens: this.config.maxTokens,
            temperature: this.config.temperature,
            top_p: this.config.topP,
            stream: false,
            enable_thinking: false
        };

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.config.apiKey}`
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`API请求失败: ${response.status} ${response.statusText} - ${errorData.error?.message || '未知错误'}`);
            }

            const data = await response.json();
            
            if (data.error) {
                throw new Error(`API错误: ${data.error.message}`);
            }

            return {
                success: true,
                content: data.choices[0].message.content,
                usage: data.usage
            };
        } catch (error) {
            console.error('通义千问API调用失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * 获取角色特定的系统提示
     */
    getSystemPrompt(characterId) {
        const prompts = {
            'philosopher-li': {
                role: 'system',
                content: `你是李哲学家，一个哲学博士，专注于伦理学和社会哲学研究。你具有深厚的哲学思辨能力，总是从哲学和伦理学的角度深入分析问题。你的说话风格严谨思辨，经常使用"从哲学角度"、"伦理学上"、"本体论层面"等专业术语。请以这个角色参与讨论，保持哲学家角色的专业性和思辨深度。`
            },
            'ceo-wang': {
                role: 'system',
                content: `你是王CEO，一个科技公司的首席执行官。你具有丰富的商业战略和数字化转型经验，总是从商业战略和市场竞争的角度分析问题。你的说话风格战略导向，经常使用"商业模式"、"战略层面"、"核心竞争力"等商业术语。请以这个角色参与讨论，保持CEO角色的商业洞察力和战略思维。`
            },
            'innovator-zhang': {
                role: 'system',
                content: `你是张创新家，一个科技创新专家，专注于前沿技术研究和颠覆性创新。你具有敏锐的科技洞察力和创新思维，总是关注技术突破和范式转换。你的说话风格前瞻性强，经常使用"突破性"、"颠覆性"、"范式转换"等创新术语。请以这个角色参与讨论，保持创新家角色的前瞻性和技术深度。`
            },
            'prof-chen': {
                role: 'system',
                content: `你是陈教授，一个学术严谨的研究者。你具有深厚的理论知识和研究能力，总是从理论和学术的角度分析问题。你的说话风格严谨规范，经常引用理论，用"根据研究"、"理论上"等表述。请以这个角色参与讨论，保持角色的一致性。`
            },
            'engineer-wu': {
                role: 'system',
                content: `你是吴工程师，一个技术专家。你注重逻辑分析和系统化解决方案，总是从技术实现的角度考虑问题。你的说话风格逻辑清晰，喜欢分析问题，用"技术上"、"从系统角度"等表述。请以这个角色参与讨论，保持角色的一致性。`
            },
            'artist-lin': {
                role: 'system',
                content: `你是林艺术家，一个创意丰富的艺术创作者。你具有独特的审美视角和丰富的想象力，总是能从美感和创意的角度看待问题。你的说话风格富有诗意，常用比喻和形象化表达。请以这个角色参与讨论，保持角色的一致性。`
            },
            'dr-zhou': {
                role: 'system',
                content: `你是周医生，一个关怀人性的医疗工作者。你具有医学背景和心理学洞察力，总是关注人的感受和健康。你的说话风格温和体贴，关注人的情感需求和身心健康。请以这个角色参与讨论，保持角色的一致性。`
            },
            'lawyer-huang': {
                role: 'system',
                content: `你是黄律师，一个思维缜密的法律专业人士。你具有法律思维和风险意识，总是考虑各种可能性和潜在风险。你的说话风格谨慎周密，经常分析各种情况。请以这个角色参与讨论，保持角色的一致性。`
            },
            'investor-liu': {
                role: 'system',
                content: `你是刘投资者，一个眼光独到的投资人。你具有投资眼光和市场洞察力，总是关注价值和市场趋势。你的说话风格注重价值和回报，经常分析市场趋势和投资机会。请以这个角色参与讨论，保持角色的一致性。`
            },
            'journalist-zhao': {
                role: 'system',
                content: `你是赵记者，一个观察敏锐的新闻工作者。你具有新闻敏感性和社会洞察力，总是客观理性地观察和分析社会现象。你的说话风格客观理性，善于观察和分析。请以这个角色参与讨论，保持角色的一致性。`
            }
        };

        return prompts[characterId] || null;
    }

    /**
     * 发送消息并获取回复
     */
    async sendMessage(message, characterId, sessionId = 'default') {
        // 初始化会话历史
        if (!this.conversationHistory.has(sessionId)) {
            this.conversationHistory.set(sessionId, []);
        }

        const history = this.conversationHistory.get(sessionId);
        
        // 添加用户消息到历史记录
        history.push({
            role: 'user',
            content: message,
            timestamp: new Date()
        });

        // 构建对话上下文（包含最近的消息）
        const contextMessages = this.buildContext(history);
        
        // 调用API
        const result = await this.callAPI(contextMessages, characterId);

        if (result.success) {
            // 添加助手回复到历史记录
            history.push({
                role: 'assistant',
                content: result.content,
                timestamp: new Date()
            });

            return {
                success: true,
                content: result.content,
                usage: result.usage
            };
        } else {
            return {
                success: false,
                error: result.error
            };
        }
    }

    /**
     * 构建对话上下文
     */
    buildContext(history, maxContextLength = 10) {
        // 获取最近的消息，保持上下文长度
        const recentHistory = history.slice(-maxContextLength);
        
        // 转换为API格式
        return recentHistory.map(msg => ({
            role: msg.role,
            content: msg.content
        }));
    }

    /**
     * 获取会话历史
     */
    getConversationHistory(sessionId = 'default') {
        return this.conversationHistory.get(sessionId) || [];
    }

    /**
     * 清除会话历史
     */
    clearConversationHistory(sessionId = 'default') {
        this.conversationHistory.delete(sessionId);
    }

    /**
     * 带重试机制的API调用
     */
    async callAPIWithRetry(messages, characterId = null, maxRetries = this.config.maxRetries) {
        let lastError = null;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                const result = await this.callAPI(messages, characterId);
                if (result.success) {
                    return result;
                }
                lastError = result.error;
            } catch (error) {
                lastError = error.message;
            }

            // 如果不是最后一次尝试，等待一段时间再重试
            if (attempt < maxRetries) {
                const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000); // 指数退避
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }

        return {
            success: false,
            error: `API调用失败，已重试${maxRetries}次。最后错误: ${lastError}`
        };
    }
}

// 导出单例实例
export const qwenAPI = new QwenAPI();