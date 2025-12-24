
import { GoogleGenAI, Type } from "@google/genai";
import { ScriptStyle, ScriptDuration } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * 核心合规性要求：
 * 严禁使用极限词（包括但不限于：最、第一、顶级、唯一、极致、绝对、100%、全网首发等）。
 * 必须符合《互联网广告管理办法》及社交平台（抖音、小红书）的内容审核规则。
 */
const COMPLIANCE_STRICTURE = `
合规性严令：
1. 严禁使用任何“极限词”和夸大宣传词汇（例如：最、第一、唯一、顶级、极致、绝对、100%、全网、冠等）。
2. 内容需真实客观，以“匠心”、“工艺”、“天然”、“专业”等中性偏褒义的词汇代替。
3. 必须符合抖音、小红书的平台敏感词审核机制，确保内容可正常发布且不被限流。
`;

export const researchTrendingTopics = async (persona: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `作为一名专为手工床垫厂老板娘（人设：${persona}）服务的社交媒体策划，请针对抖音（短视频）和小红书（图文笔记）平台提供5个热门选题。
    核心选题必须紧密围绕以下三个关键词展开：
    1. “手工床垫”
    2. “马尾毛床垫”
    3. “马尾毛手工床垫”
    
    ${COMPLIANCE_STRICTURE}

    选题方向：
    - 揭秘马尾毛的采集与古法手工处理流程。
    - 为什么“马尾毛手工床垫”在奢华家居界备受推崇？
    - 现场演示手工缝制围边的匠心过程。
    - 马尾毛材质的透气性实验展示。
    - 资深客户的定制心得：为什么他们青睐马尾毛手工床垫？`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "包含关键词且合规的爆款标题" },
            reason: { type: Type.STRING, description: "选题背后的流量逻辑或用户痛点" },
            viralPotential: { type: Type.STRING, enum: ['High', 'Medium'] }
          },
          required: ["title", "reason", "viralPotential"]
        }
      }
    }
  });

  return JSON.parse(response.text);
};

export const generateVideoScript = async (
  topic: string, 
  platform: 'Douyin' | 'Xiaohongshu', 
  persona: string, 
  style: ScriptStyle, 
  duration: ScriptDuration
) => {
  const ai = getAI();
  const isXHS = platform === 'Xiaohongshu';
  
  const prompt = isXHS 
    ? `针对选题“${topic}”，创作一份小红书爆款图文笔记。
    人设背景：${persona}。创作风格：${style}。
    要求：
    1. 标题：3-5个爆款标题建议（带Emoji）。
    2. 正文：采用小红书典型的排版（多Emoji、有层次感、语气亲切、像在分享生活）。
    3. 配图：提供5-7张配图建议（包括封面图和内页图）。
    4. 标签：包含5-8个热门搜索标签。
    5. 核心：自然融入“手工床垫”、“马尾毛床垫”和“马尾毛手工床垫”。
    ${COMPLIANCE_STRICTURE}`
    : `针对选题“${topic}”，创作一份抖音短视频拍摄脚本。
    人设背景：${persona}。创作风格：${style}。预估时长：${duration}。
    要求：
    1. 结构：包含黄金3秒开头、分镜描述（画面）、旁白文案。
    2. 节奏：紧凑且符合短视频逻辑。
    3. 核心：自然融入“手工床垫”、“马尾毛床垫”和“马尾毛手工床垫”。
    ${COMPLIANCE_STRICTURE}`;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          hook: { type: Type.STRING, description: isXHS ? "笔记标题建议" : "黄金3秒开头" },
          content: { type: Type.STRING, description: isXHS ? "笔记正文（带Emoji排版）" : "整体脚本梗概" },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING, description: isXHS ? "配图序号" : "时间轴" },
                visual: { type: Type.STRING, description: isXHS ? "配图/封面拍摄建议" : "画面内容描述" },
                audio: { type: Type.STRING, description: isXHS ? "该配图对应的文字重点/标签" : "配音/旁白文案" }
              },
              required: ["time", "visual", "audio"]
            }
          }
        },
        required: ["hook", "content", "scenes"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const generateMoreScenes = async (concept: string, topic: string, persona: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `作为手工床垫厂老板娘（人设：${persona}），你正在完善关于“${topic}”的内容。
    
    请根据灵感概念追加2-3个分镜或内容模块：
    概念灵感：“${concept}”
    
    ${COMPLIANCE_STRICTURE}
    
    要求：
    1. 分格需一致。
    2. 必须包含关键词“手工床垫”或“马尾毛床垫”。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            time: { type: Type.STRING },
            visual: { type: Type.STRING },
            audio: { type: Type.STRING }
          },
          required: ["time", "visual", "audio"]
        }
      }
    }
  });

  return JSON.parse(response.text);
};
