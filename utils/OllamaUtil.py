import json
import random

import ollama
import requests
import tiktoken
from openai import OpenAI

from utils import MySQLUtil
from utils.Config import Model

model = Model()
models = model.get_models_dict()

TOKEN_THRESHOLD = 4000
""" 流式对话 """
def chat_offline_stream(messages,model_code):
    params = {
        "model": model_code,  # 使用的模型
        "messages": messages,
        "stream": True,
    }
    response = requests.post(
        url="http://localhost:11434/api/chat",
        headers={"Content-Type": "application/json"},
        json=params, stream=True)
    # 遍历得到响应流数据内容
    try:
        for line in response.iter_lines():
            if line:
                body = json.loads(line.decode('utf-8'))
                content = body.get("message").get("content", "")
                think = body.get("message").get("thinking", "")
                print(content)
                print(think)
                # 转换为json字典
                data = json.dumps({
                    "content": content,
                    "think": think
                }, ensure_ascii=False)
                yield data + "\n"
                if body.get("done"):
                    print("ollama结束了")
                    yield json.dumps({"content": "[DONE]"}) + "\n"
                    break
    finally:
        response.close()

def chat_online_stream(messages, model):
    print("开始在线模型"+model)
    client = OpenAI(
        api_key=models.get(model).get("api_key"),
        base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
    )
    completion = client.chat.completions.create(
        model=model,
        messages=messages,  # 传递构造好的数组
        stream=True,
        stream_options={"include_usage": True},
    )
    try:
        for chunk in completion:
            # 检查是否有 choices (usage 统计行可能没有 choices)
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta
            # 提取内容
            content_piece = getattr(delta, 'content', "") or ""
            # 阿里云百炼/DeepSeek 通常将思考过程放在 reasoning_content 中
            think_piece = getattr(delta, 'reasoning_content', "") or ""
            # 打印调试
            if content_piece: print(f"Content: {content_piece}")
            if think_piece: print(f"Think: {think_piece}")
            # 封装成与 offline 函数一致的 JSON 格式
            data = json.dumps({
                "content": content_piece,
                "think": think_piece
            }, ensure_ascii=False)
            yield data + "\n"
            # 检查是否结束
            if chunk.choices[0].finish_reason is not None:
                print("在线流结束了")
                yield json.dumps({"content": "[DONE]"}) + "\n"
                break
    except Exception as e:
        print(f"发生错误: {e}")
""" 非流式对话 """
def chat_offline_no_stream(messages,model_code):
    params = {
        "model": model_code,  # 使用的模型
        "messages": messages,
        "stream": False,
        "think": False
    }
    response = requests.post(
        url="http://localhost:11434/api/chat",
        headers={"Content-Type": "application/json"},
        json=params)
    if response.status_code == 200:
        result = response.json()
        return result.get("message").get("content")
    else:
        return ""

def chat_online_no_stream(messages, model_code):
    print("开始在线模型"+model_code)
    client = OpenAI(
        api_key=models.get(model_code).get("api_key"),
        base_url="https://dashscope.aliyuncs.com/compatible-mode/v1",
    )

    completion = client.chat.completions.create(
        model=model_code,
        messages=messages, # 传递构造好的数组
        stream=False,
    )
    return completion.choices[0].message.content


""" 压缩算法 """
def get_formatted_messages(conversation_id, current_query):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()  # 返回字典格式方便操作
    # 获取会话摘要和最近 10 条历史记录
    cursor.execute("SELECT summary FROM conversations WHERE id = %s", [conversation_id])
    conv = cursor.fetchone()
    summary = conv[0] if conv and conv[0] else ""
    cursor.execute("""SELECT question, answer
                      FROM history
                      WHERE conversation_id = %s
                      ORDER BY id DESC LIMIT 10""", [conversation_id])
    # 获取列名
    columns = [col[0] for col in cursor.description]
    # 组装字典列表
    history_rows = [dict(zip(columns, row)) for row in cursor.fetchall()]
    history_rows.reverse()  # 恢复正序
    # 构造基础 Messages
    messages = [{"role": "system", "content": "你是一个专业的python学习顾问"}]
    # 注入摘要
    if summary:
        messages.append({"role": "system", "content": f"这是之前的对话摘要：{summary}"})
    # 注入最近历史
    for row in history_rows:
        messages.append({"role": "user", "content": row['question']})
        messages.append({"role": "assistant", "content": row['answer']})
    # 注入当前问题
    messages.append({"role": "user", "content": current_query})
    # 检查 Token 长度
    current_tokens = num_tokens_from_messages(messages)
    if current_tokens > TOKEN_THRESHOLD: # 如果上下文过长，则执行上下文压缩逻辑
        new_summary = generate_summary(messages[:-1])  # 对除了当前问题以外的内容做摘要
        # 更新数据库中的摘要
        cursor.execute("UPDATE conversations SET summary = %s WHERE id = %s", [new_summary, conversation_id])
        cnn.commit()
        # 重新构造精简后的 messages
        messages = [
            {"role": "system", "content": "你是一个专业的python学习顾问"},
            {"role": "system", "content": f"这是历史背景摘要：{new_summary}"},
            {"role": "user", "content": current_query}
        ]
    MySQLUtil.close_connection(cursor, cnn)
    return messages


def generate_summary(old_messages):
    """
    总结消息
    """
    # 将消息列表转为文本块
    history_text = "\n".join([f"{m['role']}: {m['content']}" for m in old_messages])
    prompt = f"请简要总结以下对话要点，不超过300字：\n{history_text}\n总结："
    try:
        # 使用 generate 接口
        response = ollama.generate(
            model='qwen3:0.6b',
            prompt=prompt,
            options={
                'temperature': 0.3,
                'num_ctx': 2048  # 设置上下文窗口大小
            },
            think=False,
        )
        summary = response['response'].strip()
        print(f"--- 摘要生成成功: {summary[:30]}... ---")
        return summary

    except Exception as e:
        print(f"Ollama 库调用失败: {e}")
        return ""


def num_tokens_from_messages(messages):
    """
    计算发送给模型的 messages 列表总共占用的 Token 数量
    """
    # 模型编码器
    encoding = tiktoken.get_encoding("cl100k_base")
    num_tokens = 0
    for message in messages:
        # 每条消息都有基础开销（角色标签、换行等），大约 4 Token
        num_tokens += 4
        for key, value in message.items():
            num_tokens += len(encoding.encode(value))
    # 最后还有 2 个 Token 的开销用于提示回复
    num_tokens += 2
    return num_tokens

""" 模型获取 """
def get_model_meta():
    meta_list = list(model.models_meta)

    # 2. 随机打散顺序
    random.shuffle(meta_list)
    return {
        "code": 200,
        "msg": "ok",
        "data": [
            {
                "code": item[0],
                "method": item[1],
                "icon": item[2],
                "type": item[3]
            }
            for item in meta_list  # 使用打散后的列表
        ]
    }

if __name__ == '__main__':
    gen = chat_online_no_stream('早上好','deepseek-v3.2')
    print(gen)
