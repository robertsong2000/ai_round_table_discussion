// 阿里云通义千问API配置
const ALIYUN_CONFIG = {
    // API端点配置
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    
    // 模型配置
    model: 'qwen-turbo', // 可选: qwen-turbo, qwen-plus, qwen-max
    
    // 请求配置
    timeout: 30000, // 30秒超时
    maxRetries: 3, // 最大重试次数
    
    // 对话配置
    maxTokens: 200, // 最大回复长度（200字限制）
    temperature: 0.7, // 创造性参数 (0-1)
    topP: 0.8 // 采样参数
};

// 从.env文件读取配置
async function loadConfigFromEnv() {
    try {
        // 尝试读取.env文件
        const response = await fetch('.env');
        if (!response.ok) {
            console.warn('未找到.env文件，使用默认配置');
            return ALIYUN_CONFIG;
        }
        
        const envContent = await response.text();
        const envConfig = {};
        
        // 解析.env文件内容
        envContent.split('\n').forEach(line => {
            line = line.trim();
            if (line && !line.startsWith('#')) {
                const [key, value] = line.split('=');
                if (key && value) {
                    envConfig[key.trim()] = value.trim().replace(/^["']|["']$/g, '');
                }
            }
        });
        
        return {
            ...ALIYUN_CONFIG,
            apiKey: envConfig.ALIYUN_API_KEY || envConfig.DASHSCOPE_API_KEY,
            model: envConfig.ALIYUN_MODEL || ALIYUN_CONFIG.model
        };
        
    } catch (error) {
        console.warn('读取.env文件失败，使用默认配置:', error);
        return ALIYUN_CONFIG;
    }
}

// 导出配置加载函数
export async function getConfig() {
    const config = await loadConfigFromEnv();
    
    // 验证必要配置
    if (!config.apiKey) {
        console.warn('警告：未配置API密钥，将使用模拟对话模式');
        console.warn('请在.env文件中设置：');
        console.warn('ALIYUN_API_KEY=your_api_key');
        return null;
    }
    
    return config;
}

// 默认配置（用于fallback）
export const defaultConfig = ALIYUN_CONFIG;