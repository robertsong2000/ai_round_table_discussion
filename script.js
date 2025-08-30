class AIRoundTable {
    constructor() {
        this.selectedCharacters = new Set();
        this.isDiscussing = false;
        this.isPaused = false;
        this.discussionInterval = null;
        this.currentSessionId = null;
        this.discussionTopic = null;
        this.currentSpeakerIndex = 0;
        this.apiAvailable = false;
        this.discussionRound = 0;
        this.maxRounds = 15;
        this.conversationHistory = [];
        this.consensusKeywords = ['同意', '共识', '认同', '共同', '一致', '总结', '归纳', '总之', '说到底'];
        this.tokenUsage = {
            total: 0,
            perRound: {},
            perCharacter: {},
            perMessage: []
        };
        
        this.characters = {
            'philosopher-li': {
                name: '李哲学家',
                avatar: '👨‍🏫',
                personality: '哲学博士，专注于伦理学和社会哲学研究，具有深厚的哲学思辨能力',
                speakingStyle: '严谨思辨，经常使用"从哲学角度"、"伦理学上"、"本体论层面"'
            },
            'ceo-wang': {
                name: '王CEO',
                avatar: '👨‍💼',
                personality: '科技公司CEO，具有丰富的商业战略和数字化转型经验',
                speakingStyle: '战略导向，经常使用"商业模式"、"战略层面"、"核心竞争力"'
            },
            'innovator-zhang': {
                name: '张创新家',
                avatar: '👨‍🔬',
                personality: '科技创新专家，专注于前沿技术研究和颠覆性创新',
                speakingStyle: '前瞻性强，经常使用"突破性"、"颠覆性"、"范式转换"'
            },
            'prof-chen': {
                name: '陈教授',
                avatar: '👩‍🏫',
                personality: '学术严谨，具有深厚的理论知识和研究能力',
                speakingStyle: '严谨规范，经常引用理论，用"根据研究"、"理论上"'
            },
            'engineer-wu': {
                name: '吴工程师',
                avatar: '👨‍🔧',
                personality: '技术专家，注重逻辑分析和系统化解决方案',
                speakingStyle: '逻辑清晰，喜欢分析问题，用"技术上"、"从系统角度"'
            },
            'artist-lin': {
                name: '林艺术家',
                avatar: '👩‍🎨',
                personality: '创意丰富，具有独特的审美视角和想象力',
                speakingStyle: '富有诗意，常用比喻和形象化表达'
            },
            'dr-zhou': {
                name: '周医生',
                avatar: '👨‍⚕️',
                personality: '关怀人性，具有医学背景和心理学洞察力',
                speakingStyle: '温和体贴，关注人的感受和健康'
            },
            'lawyer-huang': {
                name: '黄律师',
                avatar: '👩‍⚖️',
                personality: '思维缜密，具有法律思维和风险意识',
                speakingStyle: '谨慎周密，经常考虑各种可能性'
            },
            'investor-liu': {
                name: '刘投资者',
                avatar: '👨‍💼',
                personality: '眼光独到，具有投资眼光和市场洞察力',
                speakingStyle: '注重价值和回报，分析市场趋势'
            },
            'journalist-zhao': {
                name: '赵记者',
                avatar: '👩‍🔬',
                personality: '观察敏锐，具有新闻敏感性和社会洞察力',
                speakingStyle: '客观理性，善于观察和分析社会现象'
            }
        };
        
        this.init();
        
        // 尝试加载API模块
        this.loadAPI();
    }
    
    loadAPI() {
        // 动态加载API模块
        import('./api.js').then(module => {
            this.qwenAPI = module.qwenAPI;
            this.apiAvailable = true;
            console.log('通义千问API加载成功');
        }).catch(error => {
            console.warn('API模块加载失败，将使用模拟对话模式:', error);
            this.apiAvailable = false;
        });
    }
    
    init() {
        this.bindEvents();
        this.updateCharCounter();
        this.updateSelectedCount();
    }
    
    bindEvents() {
        // 话题输入字符计数
        const topicInput = document.getElementById('topicInput');
        topicInput.addEventListener('input', () => {
            this.updateCharCounter();
            this.validateForm();
        });
        
        // 示例话题按钮点击事件
        const exampleButtons = document.querySelectorAll('.example-btn');
        exampleButtons.forEach(button => {
            button.addEventListener('click', () => {
                const topic = button.dataset.topic;
                document.getElementById('topicInput').value = topic;
                this.updateCharCounter();
                this.validateForm();
                
                // 滚动到输入框
                document.getElementById('topicInput').scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'center' 
                });
                
                // 添加视觉反馈
                const input = document.getElementById('topicInput');
                input.style.borderColor = '#667eea';
                input.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                
                setTimeout(() => {
                    input.style.borderColor = '#e2e8f0';
                    input.style.boxShadow = 'none';
                }, 1000);
            });
        });
        
        // 角色选择
        const characterCards = document.querySelectorAll('.character-card');
        characterCards.forEach(card => {
            card.addEventListener('click', () => {
                const checkbox = card.querySelector('input[type="checkbox"]');
                checkbox.checked = !checkbox.checked;
                this.toggleCharacter(card.dataset.character, checkbox.checked);
            });
            
            const checkbox = card.querySelector('input[type="checkbox"]');
            checkbox.addEventListener('change', (e) => {
                this.toggleCharacter(card.dataset.character, e.target.checked);
            });
        });
        
        // 控制按钮
        document.getElementById('startDiscussion').addEventListener('click', () => {
            this.startDiscussion();
        });
        
        document.getElementById('resetForm').addEventListener('click', () => {
            this.resetForm();
        });
        
        document.getElementById('stopDiscussion').addEventListener('click', () => {
            this.stopDiscussion();
        });
        
        document.getElementById('pauseDiscussion').addEventListener('click', () => {
            this.pauseDiscussion();
        });
        
        document.getElementById('resumeDiscussion').addEventListener('click', () => {
            this.resumeDiscussion();
        });
    }
    
    updateCharCounter() {
        const topicInput = document.getElementById('topicInput');
        const charCount = document.getElementById('charCount');
        charCount.textContent = topicInput.value.length;
    }
    
    updateSelectedCount() {
        const selectedCount = document.getElementById('selectedCount');
        selectedCount.textContent = this.selectedCharacters.size;
    }
    
    toggleCharacter(characterId, isSelected) {
        const card = document.querySelector(`[data-character="${characterId}"]`);
        
        if (isSelected) {
            if (this.selectedCharacters.size >= 10) {
                // 如果已经选择了10个，取消选择
                const checkbox = card.querySelector('input[type="checkbox"]');
                checkbox.checked = false;
                return;
            }
            this.selectedCharacters.add(characterId);
            card.classList.add('selected');
        } else {
            this.selectedCharacters.delete(characterId);
            card.classList.remove('selected');
        }
        
        this.updateSelectedCount();
        this.validateForm();
    }
    
    validateForm() {
        const topicInput = document.getElementById('topicInput');
        const startButton = document.getElementById('startDiscussion');
        
        const hasTopic = topicInput.value.trim().length > 0;
        const hasCharacters = this.selectedCharacters.size > 0;
        
        startButton.disabled = !(hasTopic && hasCharacters);
    }
    
    startDiscussion() {
        const topicInput = document.getElementById('topicInput');
        const topic = topicInput.value.trim();
        
        if (!topic || this.selectedCharacters.size === 0) {
            return;
        }
        
        this.isDiscussing = true;
        this.isPaused = false;
        
        // 隐藏输入区域，显示讨论区域
        document.querySelector('.topic-input').style.display = 'none';
        document.querySelector('.character-selection').style.display = 'none';
        document.querySelector('.control-panel').style.display = 'none';
        document.getElementById('discussionArea').style.display = 'block';
        
        // 清空消息容器
        const messagesContainer = document.getElementById('messagesContainer');
        messagesContainer.innerHTML = '';
        
        // 添加话题介绍
        this.addSystemMessage(`讨论话题：${topic}`);
        this.addSystemMessage(`参与者：${Array.from(this.selectedCharacters).map(id => this.characters[id].name).join('、')} 开始讨论`);
        
        // 开始真实对话
        this.startRealDiscussion(topic);
    }
    
    startRealDiscussion(topic) {
        this.discussionTopic = topic;
        this.currentSessionId = `session_${Date.now()}`;
        this.currentSpeakerIndex = 0;
        this.discussionRound = 0;
        this.conversationHistory = [];
        this.tokenUsage = {
            total: 0,
            perRound: {},
            perCharacter: {},
            perMessage: []
        };
        
        // 初始化每个角色的token计数
        Array.from(this.selectedCharacters).forEach(id => {
            this.tokenUsage.perCharacter[id] = 0;
        });
        
        // 清空API会话历史
        if (this.apiAvailable && this.qwenAPI) {
            this.qwenAPI.clearConversationHistory(this.currentSessionId);
        }
        
        // 添加系统提示消息
        this.addSystemMessage('正在初始化AI对话...');
        this.addSystemMessage(`讨论将在最多${this.maxRounds}轮内完成，将自动收敛到共识`);
        
        // 延迟开始对话，让用户有时间看到初始化消息
        setTimeout(() => {
            this.nextSpeaker();
        }, 2000);
    }
    
    async nextSpeaker() {
        if (!this.isDiscussing || this.isPaused) {
            return;
        }
        
        // 检查是否达到最大轮次
        if (this.discussionRound >= this.maxRounds) {
            this.addSystemMessage('讨论已达到最大轮次，正在总结共识...');
            setTimeout(() => {
                this.generateConsensus();
            }, 2000);
            return;
        }
        
        // 检查是否已达成共识
        if (this.checkConsensusReached()) {
            this.addSystemMessage('讨论已达成共识，正在总结...');
            setTimeout(() => {
                this.generateConsensus();
            }, 2000);
            return;
        }
        
        const characterArray = Array.from(this.selectedCharacters);
        const characterId = characterArray[this.currentSpeakerIndex];
        const character = this.characters[characterId];
        
        // 显示正在输入状态
        this.showTypingIndicator(character);
        
        try {
            let message;
            
            if (this.apiAvailable && this.qwenAPI) {
                // 使用真实API，根据轮次调整提示
                message = await this.getAIResponse(characterId);
            } else {
            // 使用模拟对话，根据轮次调整内容
            
            // 调试信息：在控制台显示模拟对话的系统提示
            const contextLength = this.buildDiscussionContext(characterId).length;
            console.log(`=== ${character.name} 的模拟对话提示 ===`);
            console.log('角色:', character.name);
            console.log('个性描述:', character.personality);
            console.log('说话风格:', character.speakingStyle);
            console.log('当前轮次:', this.discussionRound);
            console.log('上下文长度:', contextLength);
            console.log('====================================');
            
            message = this.generateMessage(character, this.discussionTopic, this.discussionRound);
            
            // 模拟token用量计算
            const inputTokens = Math.ceil(contextLength * 1.5);
            const outputTokens = Math.ceil(message.length * 1.5);
            const totalTokens = inputTokens + outputTokens;
            
            // 记录token用量
            this.recordTokenUsage(characterId, totalTokens, inputTokens, outputTokens);
            
            // 调试信息：显示模拟回复
            console.log(`${character.name} 的模拟回复:`, message);
        }
            
            // 获取当前发言的token数
            const currentMessage = this.tokenUsage.perMessage[this.tokenUsage.perMessage.length - 1];
            const tokenCount = currentMessage ? currentMessage.tokens : null;
            
            // 移除输入状态，显示消息
            this.hideTypingIndicator();
            this.addCharacterMessage(character, message, tokenCount);
            
            // 记录消息到历史
            this.conversationHistory.push({
                author: character.name,
                content: message,
                round: Math.floor(this.discussionRound / characterArray.length) + 1
            });
            
        } catch (error) {
            console.error('获取AI回复失败:', error);
            this.hideTypingIndicator();
            this.addSystemMessage(`${character.name}暂时无法发言，跳过...`);
        }
        
        // 增加讨论轮次
        this.discussionRound++;
        
        // 准备下一个发言人
        this.currentSpeakerIndex = (this.currentSpeakerIndex + 1) % characterArray.length;
        
        // 设置下一个发言（根据轮次调整间隔）
        if (this.isDiscussing && !this.isPaused) {
            // 后期轮次发言间隔更短，加快收敛
            const baseDelay = this.discussionRound > 10 ? 3000 : 5000;
            const nextDelay = baseDelay + Math.random() * 2000;
            setTimeout(() => {
                this.nextSpeaker();
            }, nextDelay);
        }
    }
    async getAIResponse(characterId) {
        if (!this.qwenAPI) {
            throw new Error('API未初始化');
        }
        
        // 构建对话上下文
        const context = this.buildDiscussionContext(characterId);
        
        // 调试信息：在控制台显示系统提示词
        const character = this.characters[characterId];
        console.log(`=== ${character.name} 的系统提示词 ===`);
        console.log('角色:', character.name);
        console.log('个性描述:', character.personality);
        console.log('说话风格:', character.speakingStyle);
        console.log('完整上下文提示:', context.substring(0, 200) + '...');
        console.log('====================================');
        
        // 计算输入token数（粗略估计：中文字符数*1.5）
        const inputTokens = Math.ceil(context.length * 1.5);
        
        // 调用API获取回复
        const result = await this.qwenAPI.sendMessage(
            context,
            characterId,
            this.currentSessionId
        );
        
        if (!result.success) {
            throw new Error(result.error || 'API调用失败');
        }
        
        // 计算输出token数
        const outputTokens = Math.ceil(result.content.length * 1.5);
        const totalTokens = inputTokens + outputTokens;
        
        // 记录token用量
        this.recordTokenUsage(characterId, totalTokens, inputTokens, outputTokens);
        
        // 限制回复长度在200字以内
        let response = result.content;
        if (response.length > 200) {
            response = response.substring(0, 200);
            // 确保在完整的句子处截断
            const lastSentenceEnd = Math.max(
                response.lastIndexOf('。'),
                response.lastIndexOf('！'),
                response.lastIndexOf('？')
            );
            if (lastSentenceEnd > 100) {
                response = response.substring(0, lastSentenceEnd + 1);
            }
        }
        
        // 调试信息：显示AI回复
        console.log(`${character.name} 的回复:`, response);
        
        return response;
    }
        
    buildDiscussionContext(characterId) {
        const character = this.characters[characterId];
        
        // 获取之前的对话历史
        const conversationHistory = this.qwenAPI.getConversationHistory(this.currentSessionId);
        
        // 构建之前的对话内容摘要
        let previousMessages = '';
        if (conversationHistory.length > 0) {
            const recentMessages = conversationHistory.slice(-6); // 获取最近6条消息
            previousMessages = recentMessages.map(msg => {
                // 如果是用户消息（系统消息），标记为讨论引导
                if (msg.role === 'user') {
                    return `[讨论引导] ${msg.content.substring(0, 100)}...`;
                }
                // 如果是助手消息，显示发言者
                return `[发言] ${msg.content}`;
            }).join('\n\n');
        }
        
        // 构建包含上下文的讨论提示
        const contextPrompt = `我们正在进行一个圆桌讨论，话题是："${this.discussionTopic}"。

参与者包括：${Array.from(this.selectedCharacters).map(id => this.characters[id].name).join('、')}。

请以${character.name}的身份参与讨论，${character.personality}。${character.speakingStyle}

${previousMessages ? `之前的讨论内容：
${previousMessages}

请基于以上内容进行回应或补充，可以赞同、质疑或深化其他人的观点。` : '请开始第一轮讨论，可以提出你的核心观点或问题。'}

请保持对话的连贯性和自然性，回复请控制在200字以内。`;
        
        return contextPrompt;
    }
    
    addCharacterMessage(character, message, tokenCount = null) {
        const messagesContainer = document.getElementById('messagesContainer');
        const messageElement = document.createElement('div');
        messageElement.className = 'message';
        
        const now = new Date();
        const timeString = now.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        // 如果有token计数，显示在时间上
        const timeDisplay = tokenCount ? `${timeString} · ${tokenCount} tokens` : timeString;
        
        messageElement.innerHTML = `
            <div class="message-header">
                <span class="message-avatar">${character.avatar}</span>
                <span class="message-author">${character.name}</span>
                <span class="message-time">${timeDisplay}</span>
            </div>
            <div class="message-content">${message}</div>
        `;
        
        messagesContainer.appendChild(messageElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    generateMessage(character, topic, turn) {
        // 获取当前讨论的所有消息
        const messagesContainer = document.getElementById('messagesContainer');
        const allMessages = Array.from(messagesContainer.querySelectorAll('.message:not(.system-message):not(.typing-indicator)'));
        
        // 获取最近的消息作为上下文
        let contextMessages = [];
        if (allMessages.length > 0) {
            const recentMessages = allMessages.slice(-3); // 获取最近3条消息
            contextMessages = recentMessages.map(msg => {
                const author = msg.querySelector('.message-author')?.textContent || '';
                const content = msg.querySelector('.message-content')?.textContent || '';
                return { author, content };
            });
        }
        
        // 计算当前轮次
        const characterArray = Array.from(this.selectedCharacters);
        const totalCharacters = characterArray.length;
        const currentRound = Math.floor(turn / totalCharacters) + 1;
        
        // 根据轮次调整回应策略
        let strategy = 'initial';
        if (currentRound <= 2) {
            strategy = 'initial'; // 初期：表达观点
        } else if (currentRound <= 6) {
            strategy = 'response'; // 中期：回应他人观点
        } else if (currentRound <= 10) {
            strategy = 'synthesis'; // 后期：寻找共识
        } else {
            strategy = 'consensus'; // 结束：达成共识
        }
        
        // 基于上下文和轮次生成更有针对性的回复
        const contextualResponses = {
            'philosopher-li': {
                initial: `关于${topic}，我觉得我们得先想想它到底意味着什么...`,
                response: contextMessages.length > 0 ? `刚才${contextMessages[contextMessages.length-1].author}说得很有意思，这让我想到一个问题...` : `听了大家的想法，我觉得从做人的角度来说...`,
                synthesis: contextMessages.length > 0 ? `综合${contextMessages.map(m => m.author).join('和')}的观点，我认为...` : `我觉得${topic}背后其实反映了我们每个人都会遇到的问题...`,
                consensus: `说到底，${topic}还是跟我们的日常生活息息相关，大家都认同...`
            },
            'ceo-wang': {
                initial: `说到${topic}，我觉得关键是要看它能不能真正解决问题...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}提到的问题很实际，我觉得...` : `从商业角度看，${topic}的核心在于...`,
                synthesis: contextMessages.length > 0 ? `结合大家的讨论，我觉得可以这样做...` : `我觉得${topic}最重要的核心在于找到最适合的方法...`,
                consensus: `最终我们达成共识：${topic}还是要回归到用户需求本身...`
            },
            'innovator-zhang': {
                initial: `说到${topic}，我突然想到一个可能完全不同的思路...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}的脑洞真大，这让我想到一个新点子...` : `其实${topic}不一定非得按老办法来，我们可以试试...`,
                synthesis: contextMessages.length > 0 ? `我觉得${contextMessages[contextMessages.length-1].author}说得很对，可以在此基础上...` : `我觉得${topic}的关键在于打破常规思维...`,
                consensus: `经过讨论，我们都认为${topic}需要创新性的解决方案...`
            },
            'prof-chen': {
                initial: `关于${topic}，我觉得可以从几个角度来理解...`,
                response: contextMessages.length > 0 ? `刚才${contextMessages[contextMessages.length-1].author}说得很好，我补充一点...` : `根据学术研究，${topic}的影响主要体现在...`,
                synthesis: contextMessages.length > 0 ? `综合${contextMessages.map(m => m.author).join('和')}的观点，我发现...` : `总的来说，${topic}是一个值得我们深入思考的问题...`,
                consensus: `学术界和实践都表明，${topic}需要综合考量...`
            },
            'engineer-wu': {
                initial: `从技术角度看${topic}，我觉得关键是要...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}提到的问题很实在，技术上来说...` : `其实${topic}的技术难点在于...`,
                synthesis: contextMessages.length > 0 ? `综合大家的想法，我建议可以这样操作...` : `我觉得${topic}需要整体考虑，不能只看局部...`,
                consensus: `技术上我们都认同，${topic}还是要找到最优的解决方案...`
            },
            'artist-lin': {
                initial: `我觉得${topic}就像一幅画，每个人都自己的解读...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}的描述很有感觉，${topic}让我想到...` : `从艺术的角度看，${topic}展现了不一样的魅力...`,
                synthesis: contextMessages.length > 0 ? `我很欣赏${contextMessages[contextMessages.length-1].author}的视角，从美感来说...` : `大家的讨论像一首曲子，${topic}的节奏...`,
                consensus: `艺术地来看，我们都感受到${topic}的丰富内涵...`
            },
            'dr-zhou': {
                initial: `说到${topic}，我觉得首先要考虑对人的影响...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}说得很有道理，从健康角度...` : `我注意到${topic}其实跟我们的身心健康有很大关系...`,
                synthesis: contextMessages.length > 0 ? `综合大家的想法，我觉得${topic}最重要的是...` : `从心理层面看，${topic}反映了人们的一些真实需求...`,
                consensus: `我们都认同，${topic}最终还是要回归到对人的关怀...`
            },
            'lawyer-huang': {
                initial: `说到${topic}，我觉得还是要把风险考虑清楚...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}提到的风险很重要，我觉得...` : `我觉得${topic}可能带来一些我们没注意到的问题...`,
                synthesis: contextMessages.length > 0 ? `综合大家的讨论，我觉得${topic}需要平衡各方...` : `谨慎一点说，${topic}确实需要仔细评估...`,
                consensus: `经过充分讨论，我们认为${topic}需要在保护权益的前提下推进...`
            },
            'investor-liu': {
                initial: `说到${topic}，我觉得关键是看它有没有市场潜力...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}的观点很有价值，从投资角度看...` : `我觉得${topic}很有前景，但也要注意风险...`,
                synthesis: contextMessages.length > 0 ? `听了${contextMessages[contextMessages.length-1].author}的分析，长期来看...` : `从长期看，${topic}的价值在于能否持续创造价值...`,
                consensus: `市场角度我们都认同，${topic}关键是要看实际需求和价值创造...`
            },
            'journalist-zhao': {
                initial: `说到${topic}，我觉得有很多值得报道的点...`,
                response: contextMessages.length > 0 ? `${contextMessages[contextMessages.length-1].author}说得很有意思，我觉得...` : `我觉得${topic}其实反映了大家现在很关心的一个问题...`,
                synthesis: contextMessages.length > 0 ? `听了${contextMessages[contextMessages.length-1].author}的见解，从大众角度看...` : `从大家关心的角度看，${topic}可能会...`,
                consensus: `通过讨论我们发现，${topic}确实是当前社会关注的热点话题...`
            }
        };
        
        const characterResponseMap = contextualResponses[character.id] || contextualResponses['philosopher-li'];
        let response = characterResponseMap[strategy];
        
        // 后期轮次添加总结性语言
        if (strategy === 'consensus') {
            response = response.replace(/我觉得/g, '我们都觉得')
                           .replace(/我认为/g, '我们认为')
                           .replace(/应该/g, '应该共同');
        }
        
        return response;
    }
    
    showTypingIndicator(character) {
        const messagesContainer = document.getElementById('messagesContainer');
        const indicatorElement = document.createElement('div');
        indicatorElement.className = 'message typing-indicator';
        indicatorElement.id = 'typingIndicator';
        
        indicatorElement.innerHTML = `
            <div class="message-header">
                <span class="message-avatar">${character.avatar}</span>
                <span class="message-author">${character.name}</span>
                <span class="message-time">正在输入...</span>
            </div>
            <div class="message-content">
                <span class="typing-dots">•</span>
                <span class="typing-dots">•</span>
                <span class="typing-dots">•</span>
            </div>
        `;
        
        messagesContainer.appendChild(indicatorElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    hideTypingIndicator() {
        const indicator = document.getElementById('typingIndicator');
        if (indicator) {
            indicator.remove();
        }
    }
    

    
    addSystemMessage(message) {
        const messagesContainer = document.getElementById('messagesContainer');
        const messageElement = document.createElement('div');
        messageElement.className = 'message system-message';
        
        const now = new Date();
        const timeString = now.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        messageElement.innerHTML = `
            <div class="message-header">
                <span class="message-avatar">🤖</span>
                <span class="message-author">系统</span>
                <span class="message-time">${timeString}</span>
            </div>
            <div class="message-content">${message}</div>
        `;
        
        messagesContainer.appendChild(messageElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // 记录token用量
    recordTokenUsage(characterId, totalTokens, inputTokens, outputTokens) {
        const character = this.characters[characterId];
        const characterArray = Array.from(this.selectedCharacters);
        const currentRound = Math.floor(this.discussionRound / characterArray.length) + 1;
        
        // 更新总用量
        this.tokenUsage.total += totalTokens;
        
        // 更新每轮用量
        if (!this.tokenUsage.perRound[currentRound]) {
            this.tokenUsage.perRound[currentRound] = 0;
        }
        this.tokenUsage.perRound[currentRound] += totalTokens;
        
        // 更新每个角色的用量
        this.tokenUsage.perCharacter[characterId] += totalTokens;
        
        // 记录每条消息的用量
        this.tokenUsage.perMessage.push({
            character: character.name,
            round: currentRound,
            tokens: totalTokens,
            inputTokens,
            outputTokens,
            timestamp: new Date().toLocaleTimeString('zh-CN')
        });
        
        // 显示当前轮次token用量
        this.displayTokenUsage(currentRound);
    }
    
    // 显示token用量统计（已废弃，改为在发言时间显示）
    displayTokenUsage(round) {
        // 不再单独显示系统消息，改为在发言时间显示
    }
    
    // 检查是否达成共识
    checkConsensusReached() {
        if (this.conversationHistory.length < 5) {
            return false;
        }
        
        // 检查最近几条消息是否包含共识关键词
        const recentMessages = this.conversationHistory.slice(-3);
        const consensusFound = recentMessages.some(msg => 
            this.consensusKeywords.some(keyword => 
                msg.content.includes(keyword)
            )
        );
        
        // 检查是否出现重复观点或总结性语言
        const allMessages = this.conversationHistory.map(msg => msg.content);
        const uniqueMessages = new Set(allMessages.map(msg => msg.substring(0, 50)));
        
        // 如果观点开始重复或出现总结性语言，认为接近共识
        return consensusFound || (uniqueMessages.size < allMessages.length * 0.7);
    }

    // 生成共识总结
    // 更新原有的generateConsensus方法定义
    async generateConsensus() {
        const characterArray = Array.from(this.selectedCharacters);
        
        // 如果对话历史太少，使用原有方式
        if (this.conversationHistory.length < 3) {
            this.generateBasicConsensus();
            return;
        }
        
        // 否则使用AI总结
        await this.generateAIConsensus();
    }

    // 新增：AI驱动的总结方法
    async generateAIConsensus() {
        try {
            const characterArray = Array.from(this.selectedCharacters);
            const topic = this.discussionTopic;
            
            // 构建完整的对话历史
            const conversationText = this.conversationHistory
                .map(msg => {
                    const character = this.characters[msg.characterId];
                    const characterName = character ? character.name : '未知角色';
                    return `${characterName}: ${msg.content}`;
                })
                .join('\n\n');
            
            // 构建AI总结的提示词
            const summaryPrompt = `请对以下关于"${topic}"的圆桌讨论进行专业总结：

讨论内容：
${conversationText}

请提供以下格式的总结：
1. **讨论主题概述** - 简要概括讨论的核心议题
2. **主要观点汇总** - 总结每位发言者的核心观点
3. **共识与分歧** - 明确讨论中达成的共识和尚存的分歧
4. **关键洞察** - 提炼讨论中的重要发现和洞察
5. **行动建议** - 基于讨论结果提出具体建议

请用中文回答，保持客观、专业、简洁。`;

            // 调用AI API进行总结
            let aiSummary;
            
            if (this.useRealAPI && this.apiKey) {
                // 使用真实API
                const response = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.apiKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        model: 'gpt-3.5-turbo',
                        messages: [
                            { role: 'system', content: '你是一个专业的讨论总结专家，擅长从圆桌讨论中提取关键信息并生成结构化总结。' },
                            { role: 'user', content: summaryPrompt }
                        ],
                        max_tokens: 800,
                        temperature: 0.7
                    })
                });
                
                const data = await response.json();
                aiSummary = data.choices[0].message.content;
            } else {
                // 模拟AI总结
                await new Promise(resolve => setTimeout(resolve, 2000)); // 模拟延迟
                
                // 基于讨论内容生成模拟总结
                const keyThemes = this.extractDiscussionThemes();
                aiSummary = this.generateSimulatedSummary(topic, keyThemes);
            }
            
            // 生成token用量总结
            const tokenSummary = this.generateTokenSummary();
            
            // 构建最终总结
            const finalSummary = `经过${Math.floor(this.discussionRound / characterArray.length) + 1}轮深入讨论，AI为您生成专业总结：<br><br>
            
            <div class="ai-summary-content">
                ${aiSummary.replace(/\n/g, '<br>')}
            </div>
            
            <br><strong>Token用量统计：</strong><br>
            ${tokenSummary.replace(/\n/g, '<br>')}
            
            <br><em>💡 此总结由AI大模型基于完整讨论内容智能生成</em>`;
            
            this.addSystemMessage(finalSummary);
            
        } catch (error) {
            console.error('AI总结生成失败:', error);
            // 回退到原有总结方式
            this.generateBasicConsensus();
        }
    }

    // 新增：基础总结作为备用
    generateBasicConsensus() {
        const characterArray = Array.from(this.selectedCharacters);
        const topic = this.discussionTopic;
        const keyPoints = this.extractKeyPoints();
        const tokenSummary = this.generateTokenSummary();
        
        let consensus = `经过${Math.floor(this.discussionRound / characterArray.length) + 1}轮深入讨论，我们达成了以下共识：<br><br>`;
        consensus += `<strong>关于"${topic}"的讨论总结：</strong><br><br>`;
        
        // 添加每个角色的观点总结
        if (keyPoints && keyPoints !== '各方观点精彩纷呈，进行了深入交流') {
            consensus += keyPoints;
        } else {
            // 如果没有提取到观点，显示基本信息
            const participants = characterArray.map(id => this.characters[id]?.name || '未知角色').join('、');
            consensus += `参与讨论的角色：${participants}<br>`;
            consensus += `总消息数：${this.conversationHistory.length}条<br><br>`;
        }
        
        consensus += `<br><strong>最终共识：</strong><br>`;
        consensus += this.generateConsensusStatement();
        consensus += `<br><br><strong>Token用量统计：</strong><br>`;
        consensus += tokenSummary.replace(/\n/g, '<br>');
        
        this.addSystemMessage(consensus);
        this.stopDiscussion();
    }

    // 提取关键观点
    extractKeyPoints() {
        const characterArray = Array.from(this.selectedCharacters);
        const characterSummaries = {};
        
        // 初始化每个角色的观点列表
        characterArray.forEach(id => {
            const character = this.characters[id];
            if (character) {
                characterSummaries[character.name] = {
                    name: character.name,
                    avatar: character.avatar,
                    points: [],
                    keyThemes: []
                };
            }
        });
        
        // 收集每个角色的观点
        this.conversationHistory.forEach(msg => {
            const content = msg.content;
            
            // 确定角色名称
            let characterName = '未知角色';
            
            // 方法1：从characterId获取
            if (msg.characterId && this.characters[msg.characterId]) {
                characterName = this.characters[msg.characterId].name;
            } 
            // 方法2：从消息内容提取
            else {
                const contentMatch = content.match(/^(.+?)：/);
                if (contentMatch) {
                    const extractedName = contentMatch[1];
                    // 检查是否是已知角色
                    const foundChar = Object.values(this.characters).find(c => c.name === extractedName);
                    if (foundChar) {
                        characterName = foundChar.name;
                    }
                }
            }
            
            // 清理内容，移除角色前缀
            const cleanContent = content.replace(/^(.+?)：/, '').trim();
            
            if (cleanContent && characterSummaries[characterName]) {
                characterSummaries[characterName].points.push(cleanContent);
                
                // 提取关键词主题
                const keywords = [];
                if (cleanContent.includes('人工智能') || cleanContent.includes('AI')) keywords.push('AI');
                if (cleanContent.includes('技术') || cleanContent.includes('创新')) keywords.push('技术');
                if (cleanContent.includes('商业') || cleanContent.includes('投资') || cleanContent.includes('市场')) keywords.push('商业');
                if (cleanContent.includes('社会') || cleanContent.includes('人类')) keywords.push('社会');
                if (cleanContent.includes('风险') || cleanContent.includes('挑战')) keywords.push('风险');
                if (cleanContent.includes('机遇') || cleanContent.includes('前景')) keywords.push('机遇');
                
                characterSummaries[characterName].keyThemes.push(...keywords);
            }
        });
        
        // 生成按角色分类的总结
        let summary = '';
        
        Object.values(characterSummaries).forEach(charSummary => {
            if (charSummary.points.length > 0) {
                // 去重关键词主题
                const uniqueThemes = [...new Set(charSummary.keyThemes)];
                const themeText = uniqueThemes.length > 0 ? `主要涉及：${uniqueThemes.join('、')}` : '';
                
                summary += `<div style="margin-bottom: 20px; padding: 15px; background: #f8f9fa; border-radius: 8px;">
                    <h4 style="margin: 0 0 10px 0; color: #2d3748;">
                        ${charSummary.avatar} ${charSummary.name}
                        ${themeText ? `<small style="color: #718096; font-weight: normal;">(${themeText})</small>` : ''}
                    </h4>
                    <ul style="margin: 0; padding-left: 20px; color: #4a5568;">
                        ${charSummary.points.map(point => `<li style="margin-bottom: 8px;">${point}</li>`).join('')}
                    </ul>
                </div>`;
            }
        });
        
        return summary || '各方观点精彩纷呈，进行了深入交流';
    }

    // 生成共识声明
    generateConsensusStatement() {
        const topic = this.discussionTopic;
        
        // 分析讨论中的高频关键词和观点趋势
        const allContent = this.conversationHistory.map(msg => msg.content).join(' ');
        
        // 识别主要观点倾向
        let consensusPoints = [];
        
        if (allContent.includes('人工智能') || allContent.includes('AI')) {
            consensusPoints.push('人工智能将是未来十年的核心驱动力');
        }
        if (allContent.includes('绿色能源') || allContent.includes('环保')) {
            consensusPoints.push('绿色能源转型势不可挡');
        }
        if (allContent.includes('生物科技') || allContent.includes('医疗')) {
            consensusPoints.push('生物科技创新将重塑医疗健康产业');
        }
        if (allContent.includes('风险') || allContent.includes('挑战')) {
            consensusPoints.push('需要平衡的创新与风险管控');
        }
        if (allContent.includes('投资') || allContent.includes('市场')) {
            consensusPoints.push('长期价值投资策略更为稳健');
        }
        
        // 生成基于实际讨论内容的共识声明
        if (consensusPoints.length > 0) {
            return `基于深入讨论，关于"${topic}"，我们达成以下共识：<br><br>• ${consensusPoints.join('<br>• ')}<br><br>各方一致认为，在把握机遇的同时，需要理性评估风险，制定符合实际的行动策略。`;
        } else {
            return `经过充分讨论，关于"${topic}"，各方认为需要从多个维度综合考虑，既要看到机遇，也要正视挑战，制定务实可行的行动方案。`;
        }
    }
    
    pauseDiscussion() {
        this.isPaused = true;
        document.getElementById('pauseDiscussion').style.display = 'none';
        document.getElementById('resumeDiscussion').style.display = 'inline-block';
        this.addSystemMessage('讨论已暂停');
    }
    
    resumeDiscussion() {
        this.isPaused = false;
        document.getElementById('pauseDiscussion').style.display = 'inline-block';
        document.getElementById('resumeDiscussion').style.display = 'none';
        this.addSystemMessage('讨论已恢复');
    }
    
    // 生成token用量总结
    generateTokenSummary() {
        const characterArray = Array.from(this.selectedCharacters);
        const totalRounds = Math.floor(this.discussionRound / characterArray.length) + 1;
        const totalMessages = this.tokenUsage.perMessage.length;
        
        let summary = `总token用量：${this.tokenUsage.total.toLocaleString()} tokens<br>`;
        summary += `讨论轮次：${totalRounds}轮<br>`;
        summary += `消息总数：${totalMessages}条<br>`;
        summary += `平均每条消息：${Math.round(this.tokenUsage.total / totalMessages)} tokens<br><br>`;
        
        // 每轮用量详情
        summary += `<strong>每轮token用量详情：</strong><br>`;
        for (let round = 1; round <= totalRounds; round++) {
            const roundTokens = this.tokenUsage.perRound[round] || 0;
            const messagesInRound = this.tokenUsage.perMessage.filter(msg => msg.round === round).length;
            summary += `第${round}轮：${roundTokens.toLocaleString()} tokens (${messagesInRound}条消息)<br>`;
        }
        
        // 每个角色的用量
        summary += `<br><strong>各角色token用量：</strong><br>`;
        characterArray.forEach(id => {
            const character = this.characters[id];
            const characterTokens = this.tokenUsage.perCharacter[id] || 0;
            const percentage = ((characterTokens / this.tokenUsage.total) * 100).toFixed(1);
            summary += `${character.name}：${characterTokens.toLocaleString()} tokens (${percentage}%)<br>`;
        });
        
        return summary;
    }

    stopDiscussion() {
        this.isDiscussing = false;
        this.isPaused = false;
        
        if (this.discussionInterval) {
            clearInterval(this.discussionInterval);
            this.discussionInterval = null;
        }
        
        // 清除输入状态
        this.hideTypingIndicator();
        
        this.addSystemMessage('讨论已结束');
        
        // 显示返回按钮
        setTimeout(() => {
            const backButton = document.createElement('button');
            backButton.className = 'btn btn-primary';
            backButton.textContent = '返回开始新讨论';
            backButton.style.marginTop = '20px';
            backButton.addEventListener('click', () => {
                this.resetForm();
            });
            
            // 移除旧的返回按钮
            const oldButton = document.querySelector('.discussion-controls .btn-primary');
            if (oldButton && oldButton.textContent === '返回开始新讨论') {
                oldButton.remove();
            }
            
            document.querySelector('.discussion-controls').appendChild(backButton);
        }, 1000);
    }
    
    resetForm() {
        // 重置表单状态
        document.getElementById('topicInput').value = '';
        document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = false;
        });
        document.querySelectorAll('.character-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        this.selectedCharacters.clear();
        this.updateCharCounter();
        this.updateSelectedCount();
        this.validateForm();
        
        // 重置讨论状态
        this.isDiscussing = false;
        this.isPaused = false;
        if (this.discussionInterval) {
            clearInterval(this.discussionInterval);
            this.discussionInterval = null;
        }
        
        // 显示输入区域，隐藏讨论区域
        document.querySelector('.topic-input').style.display = 'block';
        document.querySelector('.character-selection').style.display = 'block';
        document.querySelector('.control-panel').style.display = 'block';
        document.getElementById('discussionArea').style.display = 'none';
        
        // 重置按钮状态
        document.getElementById('pauseDiscussion').style.display = 'inline-block';
        document.getElementById('resumeDiscussion').style.display = 'none';
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new AIRoundTable();
});