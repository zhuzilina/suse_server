# 用于和数据库交互的层
from utils import MySQLUtil
""" 用户相关 """
def login(username):
    """
    用户返回查询的结果
    返回结果
    账号存在 ((1, 'admin', '1234'),)
    不存在 ()
    """
    # 获取对象
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    # 编写SQL语句
    SQL = "SELECT * FROM suse_chat.`user` WHERE `username`=%s;"
    # 执行SQL语句
    cursor.execute(SQL, [username,])
    # 获取查询结果
    result = cursor.fetchall()
    # 关闭连接
    MySQLUtil.close_connection(cursor, cnn)
    return result

def get_user_by_name(username):
    # 查询用户
    # 获取对象
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    # 编写SQL语句
    SQL = "SELECT * FROM suse_chat.`user` WHERE `username`=%s;"
    # 执行SQL语句
    cursor.execute(SQL, [username, ])
    # 获取查询结果
    result = cursor.fetchall()
    # 关闭连接
    MySQLUtil.close_connection(cursor, cnn)
    return result

def register(username,password):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    # 检查用户是否存在
    SQL_1 = "SELECT user_id, username, password,head_img FROM suse_chat.`user` WHERE `username`=%s;"
    SQL_2 = "INSERT INTO suse_chat.`user` (username, password) VALUES ( %s, %s);"
    try:
        cursor.execute(SQL_1, [username,])
        data = cursor.fetchall()
        if data:
            return {
                "code":401,
                "msg":"用户已经存在"
            }
        cursor.execute(SQL_2, [username,password])
        cnn.commit()
        MySQLUtil.close_connection(cursor, cnn)
        return {
            "code":200,
            "msg":"注册成功"
        }
    except Exception as e:
        print(e)
        cnn.rollback()
        MySQLUtil.close_connection(cursor, cnn)
        return {
            "code":401,
            "msg":f"注册失败：f{e}"
        }

def change_password(username,old_password,new_password):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    SQL_SELECT = "SELECT password FROM suse_chat.`user` WHERE `username`=%s;"
    SQL_UPDATE = "UPDATE suse_chat.`user` SET password = %s WHERE username = %s;"
    try:
        cursor.execute(SQL_SELECT, [username])
        user_record = cursor.fetchone()
        # 判断用户是否存在
        if user_record:
            # 判断密码是否正确
            if user_record[0]==old_password:
                # 更新密码
                cursor.execute(SQL_UPDATE, [new_password,username])
                cnn.commit()
                return {
                    "code": 200,
                    "msg": "密码修改成功"
                }

            else:
                return {
                    "code": 401,
                    "msg": "密码错误"
                }
        else:
            return {
                "code": 401,
                "msg": "用户不存在"
            }
    except Exception as e:
        print(e)
        cnn.rollback()
        return {
            "code": 401,
            "msg":f"密码修改失败:{e}"
        }
    finally:
        MySQLUtil.close_connection(cursor, cnn)


def change_avatar(username,avatar_url):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    try:
        SQL = "UPDATE suse_chat.`user` SET head_img = %s WHERE username = %s"
        cursor.execute(SQL, [avatar_url,username])
        cnn.commit()
        MySQLUtil.close_connection(cursor, cnn)
        return True
    except Exception as e:
        print(e)
        cnn.rollback()
        MySQLUtil.close_connection(cursor, cnn)
        return False

""" 消息记录相关 """
def new_chat_history(question,answer,username,conversation_id=None,parent_id=0,think=""):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    try:
        # 如果没有会话ID
        if not conversation_id or conversation_id == 0:
            # 逻辑错误：没有会话ID，但 parent_id 却不是 0 (试图在不存在的会话中建立层级)
            if parent_id > 0:
                raise ValueError("Invalid logical state: parent_id cannot be non-zero when conversation_id is missing.")
            # 正常情况：新会话的第一条消息，创建新会话
            cursor.execute("INSERT INTO conversations (username, title) VALUES(%s, %s)", [username, question[:20]])
            conversation_id = cursor.lastrowid
        # 插入消息
        SQL_INS = """INSERT INTO history (question, answer, username, parent_id, think, conversation_id)
                     VALUES (%s, %s, %s, %s, %s, %s)"""
        cursor.execute(SQL_INS, [question, answer, username, parent_id, think, conversation_id])
        msg_id = cursor.lastrowid

        if parent_id > 0:
            # 不是第一条消息，更新父消息时间
            cursor.execute("UPDATE history SET updated_at = NOW() WHERE id = %s;",[parent_id])
        cnn.commit()
        return msg_id, conversation_id
    except Exception as e:
        print(e)
        cnn.rollback()
        return None
    finally:
        MySQLUtil.close_connection(cursor, cnn)


def load_history(username):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    SQL = """
    SELECT id,question,conversation_id,updated_at FROM history h WHERE h.username = %s AND h.parent_id = 0;"""
    cursor.execute(SQL,[username])
    result = cursor.fetchall()
    MySQLUtil.close_connection(cursor, cnn)
    return result

def delete_chat_history(id):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    try:
        SQL_1 = "DELETE FROM suse_chat.history WHERE id = %s"
        SQL_2 = "DELETE FROM suse_chat.history WHERE parent_id = %s"
        cursor.execute(SQL_1, [id])
        cursor.execute(SQL_2, [id])
        cnn.commit()
        MySQLUtil.close_connection(cursor, cnn)
        return True
    except Exception as e:
        print(e)
        cnn.rollback()
        MySQLUtil.close_connection(cursor, cnn)
        return False

def get_chat_detail(parent_id):
    cnn = MySQLUtil.get_connection()
    cursor = cnn.cursor()
    SQl_1 = "SELECT * FROM suse_chat.`history` WHERE id = %s OR parent_id = %s"
    try:
        cursor.execute(SQl_1, [parent_id,parent_id])
        result = cursor.fetchall()
        MySQLUtil.close_connection(cursor, cnn)
        return result
    except Exception as e:
        print(e)
        MySQLUtil.close_connection(cursor, cnn)
        return None


if __name__ == '__main__':
    result = load_history('admin')
    print(result)