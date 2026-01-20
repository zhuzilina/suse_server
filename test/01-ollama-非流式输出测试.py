import requests

if __name__ == '__main__':
    # 接受键盘的输入
    question = input("请输入你的问题：")
    ROLE = "你是一个专业的python学习顾问"
    msg = question

    params = {
        "model": "qwen3:1.7b", # 使用的模型
        "messages":[
            {
                "role":"assistant",
                "content":ROLE
            },
            {
                "role":"user",
                "content":msg
            }
        ],
        "stream":False,
        "think":False
    }

    response = requests.post(
        url="http://localhost:11434/api/chat",
        headers={"Content-Type": "application/json"},
        json=params)
    if response.status_code == 200:
        result = response.json()
        print(result.get('message'))
    else:
        print("请求失败")