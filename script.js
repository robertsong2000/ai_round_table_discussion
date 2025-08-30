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
        
        // 清空API会话历史
        if (this.apiAvailable && this.qwenAPI) {
            this.qwenAPI.clearConversationHistory(this.currentSessionId);
        }
        
        // 添加系统提示消息
        this.addSystemMessage('正在初始化AI对话...');
        
        // 延迟开始对话，让用户有时间看到初始化消息
        setTimeout(() => {
            this.nextSpeaker();
        }, 2000);
    }
    
    async nextSpeaker() {
        if (!this.isDiscussing || this.isPaused) {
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
                // 使用真实API
                message = await this.getAIResponse(characterId);
            } else {
                // 使用模拟对话
                message = this.generateMessage(character, this.discussionTopic, this.currentSpeakerIndex);
            }
            
            // 移除输入状态，显示消息
            this.hideTypingIndicator();
            this.addCharacterMessage(character, message);
            
        } catch (error) {
            console.error('获取AI回复失败:', error);
            this.hideTypingIndicator();
            this.addSystemMessage(`${character.name}暂时无法发言，跳过...`);
        }
        
        // 准备下一个发言人
        this.currentSpeakerIndex = (this.currentSpeakerIndex + 1) % characterArray.length;
        
        // 设置下一个发言（5-8秒后）
        if (this.isDiscussing && !this.isPaused) {
            const nextDelay = 5000 + Math.random() * 3000; // 5-8秒随机间隔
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
        
        // 调用API获取回复
        const result = await this.qwenAPI.sendMessage(
            context,
            characterId,
            this.currentSessionId
        );
        
        if (!result.success) {
            throw new Error(result.error || 'API调用失败');
        }
        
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
    
    addCharacterMessage(character, message) {
        const messagesContainer = document.getElementById('messagesContainer');
        const messageElement = document.createElement('div');
        messageElement.className = 'message';
        
        const now = new Date();
        const timeString = now.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        messageElement.innerHTML = `
            <div class="message-header">
                <span class="message-avatar">${character.avatar}</span>
                <span class="message-author">${character.name}</span>
                <span class="message-time">${timeString}</span>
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
        
        // 基于上下文生成更有针对性的回复
        const contextualResponses = {
            'philosopher-li': [
                contextMessages.length > 0 ? 
                    `刚才${contextMessages[contextMessages.length-1].author}提到了一个有趣的观点。从哲学角度来看，这引发了一个更深层的思考...` :
                    `从哲学角度审视${topic}，我们需要思考其存在的本质意义...`,
                contextMessages.length > 0 ?
                    `基于${contextMessages.map(m => m.author).join('和')}刚才的讨论，我想补充一个伦理学视角...` :
                    `伦理学上分析，${topic}涉及的核心价值冲突在于...`,
                contextMessages.length > 0 ?
                    `我注意到${contextMessages[contextMessages.length-1].author}的观点中隐含了一个本体论问题...` :
                    `本体论层面来看，${topic}反映了人类存在的根本困境...`,
                contextMessages.length > 0 ?
                    `综合各位的发言，特别是${contextMessages[0].author}的观点，我认为需要进一步深化...` :
                    `从社会哲学视角，${topic}的深层矛盾体现了...`
            ],
            'ceo-wang': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}提到的观点很有启发，从商业模式角度...` :
                    `从商业模式角度，${topic}的商业价值需要重新评估...`,
                contextMessages.length > 0 ?
                    `基于刚才${contextMessages.map(m => m.author).join('和')}的讨论，我想从战略层面补充...` :
                    `战略层面考虑，${topic}的核心竞争力在于...`,
                contextMessages.length > 0 ?
                    `结合${contextMessages[contextMessages.length-1].author}的观点，数字化转型背景下...` :
                    `数字化转型背景下，${topic}的市场机遇包括...`,
                contextMessages.length > 0 ?
                    `各位的讨论很有价值，从企业战略角度，我认为${topic}...` :
                    `从企业战略角度，${topic}的长期价值体现在...`
            ],
            'innovator-zhang': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}的观点给了我灵感，突破性技术可能...` :
                    `突破性技术可能为${topic}提供全新的解决路径...`,
                contextMessages.length > 0 ?
                    `基于${contextMessages.map(m => m.author).join('和')}刚才的见解，颠覆性创新思维下...` :
                    `颠覆性创新思维下，${topic}的传统范式需要重构...`,
                contextMessages.length > 0 ?
                    `我认同${contextMessages[contextMessages.length-1].author}的看法，技术范式转换期...` :
                    `技术范式转换期，${topic}的创新机遇在于...`,
                contextMessages.length > 0 ?
                    `综合大家的观点，前沿科技视角下，${topic}的突破点...` :
                    `前沿科技视角下，${topic}的突破点可能在于...`
            ],
            'prof-chen': [
                contextMessages.length > 0 ?
                    `刚才${contextMessages[contextMessages.length-1].author}的观点很有学术价值，根据相关研究...` :
                    `根据相关研究，${topic}在学术界有多种理论解释...`,
                contextMessages.length > 0 ?
                    `结合${contextMessages.map(m => m.author).join('和')}的讨论，从理论角度分析...` :
                    `从理论角度分析，${topic}涉及到了多个学科的知识...`,
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}提到的现象很有趣，根据最新的研究成果...` :
                    `根据最新的研究成果，${topic}的影响因素包括...`,
                contextMessages.length > 0 ?
                    `各位的讨论提供了很好的案例，理论上来说...` :
                    `理论上来说，${topic}的解决路径应该遵循以下原则...`
            ],
            'engineer-wu': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}提到的问题很关键，从技术实现的角度...` :
                    `从技术实现的角度，${topic}需要考虑系统架构设计...`,
                contextMessages.length > 0 ?
                    `基于${contextMessages.map(m => m.author).join('和')}的讨论，技术上分析...` :
                    `技术上分析，${topic}的难点在于如何优化性能...`,
                contextMessages.length > 0 ?
                    `我注意到${contextMessages[contextMessages.length-1].author}提到的系统问题，从系统思维来看...` :
                    `从系统思维来看，${topic}需要整体考虑各个模块的关系...`,
                contextMessages.length > 0 ?
                    `综合大家的讨论，针对${topic}，我建议采用以下技术方案...` :
                    `针对${topic}，我建议采用以下技术方案...`
            ],
            'artist-lin': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}的表述很有画面感，${topic}就像一幅画...` :
                    `${topic}就像一幅画，需要从不同的角度来欣赏...`,
                contextMessages.length > 0 ?
                    `听了${contextMessages.map(m => m.author).join('和')}的讨论，我觉得${topic}充满了诗意...` :
                    `我觉得${topic}充满了诗意，它让我想起了...`,
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}的观点很有美感，从美学的角度...` :
                    `从美学的角度，${topic}展现了人类思想的美丽...`,
                contextMessages.length > 0 ?
                    `大家的讨论如同一首乐曲，${topic}的节奏和韵律...` :
                    `${topic}如同一首乐曲，有着独特的节奏和韵律...`
            ],
            'dr-zhou': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}提到的观点让我想到，从人的健康角度考虑...` :
                    `从人的健康角度考虑，${topic}对心理健康的影响是...`,
                contextMessages.length > 0 ?
                    `基于${contextMessages.map(m => m.author).join('和')}的讨论，我注意到${topic}会影响到人们的生活质量...` :
                    `我注意到${topic}会影响到人们的生活质量...`,
                contextMessages.length > 0 ?
                    `我认同${contextMessages[contextMessages.length-1].author}的看法，从心理学角度分析...` :
                    `从心理学角度分析，${topic}反映了人的某种需求...`,
                contextMessages.length > 0 ?
                    `综合大家的观点，关怀人性是我们讨论${topic}时需要考虑的...` :
                    `关怀人性是我们讨论${topic}时需要考虑的...`
            ],
            'lawyer-huang': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}提到的风险很重要，从法律角度分析...` :
                    `从法律角度分析，${topic}需要考虑相关法规的约束...`,
                contextMessages.length > 0 ?
                    `结合${contextMessages.map(m => m.author).join('和')}的讨论，我们需要考虑${topic}可能带来的各种风险...` :
                    `我们需要考虑${topic}可能带来的各种风险...`,
                contextMessages.length > 0 ?
                    `我同意${contextMessages[contextMessages.length-1].author}的谨慎态度，${topic}的合规性需要仔细评估...` :
                    `谨慎地说，${topic}的合规性需要仔细评估...`,
                contextMessages.length > 0 ?
                    `综合各位的发言，从责任角度来说，${topic}涉及到的各方权益需要平衡...` :
                    `从责任角度来说，${topic}涉及到的各方权益需要平衡...`
            ],
            'investor-liu': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}的观点很有投资价值，从投资角度...` :
                    `从投资角度，${topic}的市场价值如何评估？`,
                contextMessages.length > 0 ?
                    `基于${contextMessages.map(m => m.author).join('和')}的见解，我认为${topic}有很好的发展前景...` :
                    `我认为${topic}有很好的发展前景，但需要考虑...`,
                contextMessages.length > 0 ?
                    `听了${contextMessages[contextMessages.length-1].author}的分析，从长期投资的角度...` :
                    `从长期投资的角度，${topic}的价值在于...`,
                contextMessages.length > 0 ?
                    `综合大家的观点，市场趋势显示，${topic}相关的领域正在快速发展...` :
                    `市场趋势显示，${topic}相关的领域正在快速发展...`
            ],
            'journalist-zhao': [
                contextMessages.length > 0 ?
                    `${contextMessages[contextMessages.length-1].author}的观察很敏锐，从社会现象来看...` :
                    `从社会现象来看，${topic}反映了当前的社会趋势...`,
                contextMessages.length > 0 ?
                    `基于${contextMessages.map(m => m.author).join('和')}的不同观点，我观察到${topic}在不同群体中的反应...` :
                    `我观察到${topic}在不同群体中的反应各不相同...`,
                contextMessages.length > 0 ?
                    `客观地说，结合${contextMessages[contextMessages.length-1].author}的看法，${topic}的影响已经超出了我们的预期...` :
                    `客观地说，${topic}的影响已经超出了我们的预期...`,
                contextMessages.length > 0 ?
                    `综合各位的讨论，从媒体报道的角度，${topic}值得关注的关键点是...` :
                    `从媒体报道的角度，${topic}值得关注的关键点是...`
            ]
        };
        
        const characterResponses = contextualResponses[character.id || 'old-li'] || contextualResponses['old-li'];
        const messageIndex = Math.min(turn, characterResponses.length - 1);
        return characterResponses[messageIndex];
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
        
        messageElement.innerHTML = `
            <div class="message-content" style="font-style: italic; color: #718096; text-align: center;">
                ${message}
            </div>
        `;
        
        messagesContainer.appendChild(messageElement);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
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