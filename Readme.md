# 灵码 AI 对话 python辅助学习平台

## 使用说明

需要准备的环境：

1. python开发环境:

```shell
pip install -r requirements.txt
```

2. 数据库：

将数据库文件**mysql_database.sql**导入到数据库中，数据库结构如下：

![数据库结构](static/images/article/database_struct.png)

3. 配置密钥utils/Config.py
里面的密钥：
```python
class Model:
    """ 模型信息 """
    models_meta = (
        ("qwen-flash-2025-07-28","online","static/images/icons/qwen.png","text"),# 需要有ollama，且ollama是在运行中的
        ("deepseek-v3.2","online","static/images/icons/deepseek.png","text"),
        ("qwen-plus-2025-07-28","online","static/images/icons/qwen.png","text"),
        ("kimi-k2-thinking","online","static/images/icons/kimi.png","think"),
        ("qwen3-max","online","static/images/icons/qwen.png","text"),
        ("qwen3:0.6b","offline","static/images/icons/qwen.png","think"),
        ("qwen2.5:0.5b","offline","static/images/icons/qwen.png","text"),
        ("deepseek-r1:1.5b","offline","static/images/icons/deepseek.png","text"),
        ("llama3.2:1b","offline","static/images/icons/ollama.png","text"),
        ("gemma3:1b","offline","static/images/icons/gemma.png","text"),
    )

    """ 模型 """
    models = (
        ("qwen-flash-2025-07-28","online","sk-cc","think"),# 替换为真实的密钥
        ("deepseek-v3.2","online","sk-81","think"),
        ("qwen-plus-2025-07-28","online","sk-24","think"),
        ("kimi-k2-thinking","online", "sk-7f","think"),
        ("qwen3-max","online","sk-86","text"),
        ("qwen3:0.6b","offline","think"),
        ("qwen2.5:0.5b","offline","text"),
        ("deepseek-r1:1.5b","offline","text"),
        ("llama3.2:1b","offline","text"),
        ("gemma3:1b","offline","text"),
    )
    def get_models_dict(self):
        return {
            item[0]: {
                "type": item[1],
                "api_key": item[2] if len(item) == 4 else None,
                "mode": item[3] if len(item) == 4 else item[2]
            }
            for item in self.models
        }
```

4. 修改运行的ip

static/js/config.js

```js
window.GLOBAL_CONFIG = {
    // 定义全局变量
    serverUrl: 'http://10.42.0.1:8000/'
    // 其它内容...
}
```