# 登录功能逻辑处理函数，返回值是一个字典
import os
import time

import utils
from dao import UserDao
from utils import OllamaUtil

""" 用户相关 """
def login(username,password):
    # 获取用户数据
    result = UserDao.login(username)
    if len(result)==0:
        return{
            "code":401,
            "msg":"账号不存在"
        }
    # 有账号，则进行下一步
    # 判断账号和密码是否满足需求
    if username == result[0][1] and password == result[0][2]:
        return {
            "code":200,
            "msg":"登录成功",
            "username":result[0][1],
            "head_img":result[0][3],
        }
    return {
        "code":401,
        "msg":"账号密码错误"
    }

def register(username,password):
    return UserDao.register(username=username,password=password)

def change_avatar(username, file):
    if not file:
        return {"code": 401, "msg": "文件读取失败"}
    try:
        # 1. 获取旧头像路径（假设 UserDao 有根据用户名获取信息的方法）
        user_info = UserDao.get_user_by_name(username)
        old_avatar_path = user_info[0][3] if user_info else None
        # 2. 处理新文件保存
        ext = os.path.splitext(file.name)[1]
        new_filename = f"{username}_{int(time.time())}{ext}"
        new_avatar_path = f"static/images/{new_filename}"
        with open(new_avatar_path, 'wb+') as f:
            for chunk in file.chunks():
                f.write(chunk)
        # 3. 调用 DAO 更新数据库
        result = UserDao.change_avatar(username, new_avatar_path)
        if result:
            # 4. 核心逻辑：删除旧头像
            # 只有当旧路径存在、且不是默认头像时才执行删除
            if old_avatar_path and "default.png" not in old_avatar_path:
                if os.path.exists(old_avatar_path):
                    try:
                        os.remove(old_avatar_path)
                    except Exception as delete_error:
                        print(f"清理旧文件失败: {delete_error}")

            return {
                "code": 200,
                "msg": "ok",
                "new_avatar_path": new_avatar_path
            }
        else:
            return {"code": 401, "msg": "数据库更新失败"}
    except Exception as e:
        print(f"程序异常: {e}")
        return {"code": 500, "msg": str(e)}

"""  消息记录相关 """
def new_chat_history(question,answer,username,conversation_id,parent_id,think):
    # 获取存储结果id or None
    result = UserDao.new_chat_history(
        question=question,
        answer=answer,
        username=username,
        conversation_id=conversation_id,
        parent_id=parent_id,
        think=think
    )
    if result:
        return{
            "code":200,
            "msg":"保存成功",
            "msg_id":result[0],
            "con_id":result[1],
        }
    else:
        return{
            "code":401,
            "msg":"保存失败"
        }


def load_history(username):
    result = UserDao.load_history(username)
    return {
        "code":200,
        "msg":"加载成功",
        "data":[{
            'id':item[0],
            'question':item[1],
            'conversation_id':item[2],
            'updated_at':item[3].strftime("%Y-%m-%d %H:%M:%S"),
        } for item in result] # 解包
    }
def delete_chat_history(id):
    result = UserDao.delete_chat_history(id)
    if result:
        return{
            "code":200,
            "msg":"ok"
        }
    else:
        return{
            "code":401,
            "msg":"删除失败"
        }
def get_chat_detail(parent_id):
    # 获取所有消息记录
    results = UserDao.get_chat_detail(parent_id)
    return {
        "code":200,
        "data":[
            {
            "id":item[0],
            "question":item[1],
            "answer":item[2],
            "think":item[5]
            } for item in results
        ], # 解包
    }

""" 对话相关 """

def chat_stream(messages,model):
    from utils.Config import Model
    model_meta = Model()
    models = model_meta.get_models_dict()
    if models.get(model).get('type')=='online':
        return OllamaUtil.chat_online_stream(messages,model)
    else:
        return OllamaUtil.chat_offline_stream(messages, model)

def chat_no_stream(messages,model):
    from utils.Config import Model
    model_meta = Model()
    models = model_meta.get_models_dict()
    if models.get(model).get('type')=='online':
        return OllamaUtil.chat_online_no_stream(messages,model)
    else:
        return OllamaUtil.chat_offline_no_stream(messages, model)

if __name__ == '__main__':
    print(load_history('admin'))