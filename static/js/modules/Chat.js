window.Chat={
    data(){
        return {
            // 消息
            content: '',
            messages: [
                {
                    role: 'assistant', // role角色，可以有user和assistant
                    type: 'text',
                    content: "你好，我是 AI 助手", // 文本消息
                    think:'', // ai的思考
                    isCollapsed:true,
                    status:''
                }
            ],
            chatHistory: [ // 存放历史对话的数组
                {
                    id: 1, // 对话的内容的编号，唯一值
                    question: 'hello', // 用户问的问题
                    conversation_id:1,
                    updated_at:""
                }
            ],
            parent_id:0,
            conversation_id:0,
        }
    },
    methods:{
        // 对话相关
        async handleSend(){
            if (!this.content.trim()) {
                this.$message.error("请输入内容");
                return;
            }
            // 根据开关状态调用不同的方法
            if (this.isStream) {
                await this.sendMessageStream(); // 执行流式逻辑
            } else {
                this.sendMessageNoStream(); // 执行普通逻辑
            }
        },
        deleteMsg(id) {
            this.$confirm('确定要删除这段对话记录吗?', '提示', {
                confirmButtonText: '确定',
                cancelButtonText: '取消',
                type: 'warning'
            }).then(() => {
                axios({
                    url: this.serverUrl + "deleteChatHistory/", // 假设后端接口路径
                    method: "get",
                    params: { id: id }
                }).then(res => {
                    this.$message.success("删除成功");
                    this.loadHistory(); // 重新加载列表
                    // 如果删除的是当前正在进行的对话，则清空聊天框
                    if(this.parent_id === id) {
                        this.newChat();
                    }
                }).catch(err => {
                    this.$message.error("删除失败");
                });
            }).catch(() => {});
        },
        saveData(){
            // 保存用户的对话信息
            // 如果说是新聊天，那么messages的长度为3
            const len = this.messages.length;
            let question, answer,think;
            if (len === 3) {
                // 新聊天：取第2条和第3条
                question = this.messages[1].content;
                answer = this.messages[2].content;
                think = this.messages[2].think;
            } else {
                // 后续聊天：取最后两条
                question = this.messages[len - 2].content;
                answer = this.messages[len - 1].content;
                think = this.messages[len - 1].content;
            }

            try {
                axios({
                    url: this.serverUrl + "newChatHistory/",
                    method: "post",
                    data: { // axios 会自动处理 JSON.stringify
                        username: this.username,
                        question: question,
                        answer: answer,
                        think: think,
                        parent_id: this.parent_id,
                        conversation_id: this.conversation_id
                    },
                    headers: { "Content-Type": "application/json" }
                }).then(response=>{
                    const data = response.data;
                    if (data.code === 200) {
                        console.log("保存成功，新增记录ID:", data.msg_id);
                        // 只有第一次提交才更新id
                        if(this.parent_id===0){
                            this.parent_id = data.msg_id;
                            this.conversation_id = data.con_id;
                            this.loadHistory(); // 只有新开对话产生第一条记录时，刷新左侧列表
                            // 将新对话动态添加到列表最上方
                            this.chatHistory.unshift({
                                id: data.id,
                                question: question
                            });
                        }else{
                            // 如果是旧的话，更新数组中的时间戳触发排序
                            const now = new Date().toISOString();
                            // 找到那一条记录
                            const chatIndex = this.chatHistory.findIndex(item => item.id === this.parent_id);
                            if (chatIndex !== -1) {
                                // 更新该记录的时间
                                this.chatHistory[chatIndex].updated_at = now;
                                // 建议使用 Vue.set 或 展开运算符 触发更新
                                this.$set(this.chatHistory, chatIndex, { ...this.chatHistory[chatIndex] });
                            }
                        }
                    } else {
                        console.error("后端返回错误:", data.msg);
                    }
                });
            } catch (err) {
                this.$message.error(`网络请求错误: ${err.message}`);
            }

        },
        newChat() {
            console.log("新对话执行了");
            this.messages = [{
                role: 'assistant',
                type: 'text',
                content: '你好，我是 AI 助手',
            }];
            this.parent_id=0;
            this.conversation_id=0;
            this.activeChatId = '';
            this.clearContext();
        },
        isThinking(msg){
            return !!(msg.think && msg.status === "thinking");
        },
        loadHistory(){
            axios({
                    url: this.serverUrl + "loadHistory/",
                    method: "get",
                    params: {
                        "username": this.username
                    }
                }).then(response => {
                    const data = response.data; // 获取响应结果
                    //  清空历史记录列表
                    this.chatHistory = [];
                    this.chatHistory = data.data;
                    console.log(data.data);
                }).catch(err => {
                    this.$message.error(`网络请求错误${err}`);
                });
        },
        loadMsg(id,conversation_id){
            // 加载指定消息id下面的所有消息到messages中
            // 设置当前的 parent_id，这会让左侧列表对应项高亮
            this.parent_id = id;
            // 更新会话
            this.conversation_id = conversation_id;
            // 清空当前对话窗口，显示加载状态
            this.messages = [{
                role: 'assistant',
                content: '正在加载历史对话...'
            }];
            // 发起请求获取该会话的所有消息
            axios({
                url: this.serverUrl + "getChatDetail/", // 假设后端接口名为这个
                method: "get",
                params: {
                    "parent_id": id
                }
            }).then(response => {
                const data = response.data;
                if (data.code === 200) {
                    // 4. 重置消息数组
                    this.messages = [
                        { role: 'assistant', content: '你好，我是 AI 助手' }
                    ];
                    // 将后端返回的历史记录追加到数组中
                    let newMessages = [];
                    data.data.forEach(item => {
                        newMessages.push({
                            role: 'user',
                            // 对用户问题进行预解析
                            content: this.renderMarkdown(item.question)
                        });
                        newMessages.push({
                            role: 'assistant',
                            // 对 AI 回答进行预解析
                            content: this.renderMarkdown(item.answer),
                            think: item.think,
                            isCollapsed:true,
                        });
                    });
                    // 一次性更新消息数组，减少 DOM 操作次数
                    this.messages = newMessages;
                    this.$nextTick(() => {
                        this.scrollToBottom();
                    });
                }
            }).catch(err => {
                this.$message.error("加载历史消息失败");
                console.error(err);
            });
        },
        sendMessageNoStream() {
                    let input = this.content; // 获取用户输入
                    console.log("用户输入",input); // 打印用户输入
                    this.content = ""; // 清空输入框
                    if(input.trim()){ // 检查用户是否输入
                        // 将用户的消息添加到消息列表中
                        this.messages.push({
                            role:'user',
                            type:'text',
                            content: input
                        });
                        // 提示用户ai正在思考
                        this.messages.push({
                            role:'assistant',
                            type:'text',
                            content: "AI正在思考",
                            think:'',
                            status:'thinking',
                            isCollapsed:true,
                        });
                        // 下滑到最底部
                        this.$nextTick(() => {
                            this.scrollToBottom();
                        });
                        axios({
                            url: this.serverUrl + "chatNoStream/",
                            method: "get",
                            params: {
                                "content": input,
                                'model': this.currentModel,
                                'conversation_id':this.conversation_id>0?this.conversation_id:'',
                            }
                        }).then(response => {
                            let data = response.data; // 获取响应结果
                            // 将最后一条消息替换为ai的消息
                            const parsedContent = this.renderMarkdown(data.data); // 预先解析
                            this.messages[this.messages.length - 1].content = parsedContent;
                            // 消息加载完成
                            this.messages[this.messages.length - 1].status='';
                            // 调用存储当前对话结果的方法
                            this.saveData(input,data.data);
                            // 下滑到底部
                            this.$nextTick(() => {
                                this.scrollToBottom();
                            });
                            console.log(data);  // 打印结果
                        }).catch(err => {
                            this.$message.error(`网络请求错误${err}`);
                        });
                    }
                    else{
                        this.$message.error("请输入内容");
                    }
                },
        async sendMessageStream() {
            let input = this.content; // 获取用户输入
            this.content = ""; // 清空输入框
            if(input.trim()){ // 检查用户是否输入
                // 将用户的消息添加到消息列表中
                this.messages.push({
                    role:'user',
                    type:'text',
                    content: input
                });
                // 提示用户ai正在思考
                this.messages.push({
                    role:'assistant',
                    type:'text',
                    content: "AI正在思考",
                    think:'',
                    status:'thinking',
                    isCollapsed:false,
                });
                // 下滑到最底部
                this.$nextTick(() => {
                    this.scrollToBottom();
                });
                // 设置参数
                const searchParams = new URLSearchParams();
                searchParams.append('content', input);
                // 携带模型参数
                searchParams.append('model', this.currentModel);
                // 携带当前的会话id
                if(this.conversation_id>0){
                    searchParams.append('conversation_id', this.conversation_id);
                }
                // 请求流
                const response = await fetch(this.serverUrl + `chatStream/?${searchParams}`);
                // 获取reader
                const reader = response.body.getReader();
                const decode = new TextDecoder();
                // 定义一个标志，接收第一条消息片段时，更新messages
                let isFirst = true;
                // 定义一个缓冲区
                let buffer = "";
                while(true){
                    // 循环获取内容
                    const {done,value} = await reader.read();
                    if(done){
                        console.log("接收到结束");
                        break
                    }
                    buffer += decode.decode(value,{stream:true});
                    let lines = buffer.split('\n');
                    // 缓冲区只保存还没有解析的
                    buffer = lines.pop();
                    for(let line of lines){
                        if(!line.trim()) continue;
                        try{
                            const data = JSON.parse(line)
                            const content = data.content;
                            const think = data.think;
                            if(content.includes("[DONE]")){
                                // 结束了，主动退出循环
                                this.messages[this.messages.length - 1].isCollapsed=true;
                                // 保存消息
                                this.saveData();
                                return;
                            }
                            let lastMsg = this.messages[this.messages.length - 1];
                            // 更新思考
                            if(think){
                                lastMsg.think += think;
                            }
                            // 更新回答
                            if(content){
                                if(isFirst){
                                    lastMsg.content = content;
                                    lastMsg.status = '';
                                    // 更新标志
                                    isFirst=false;
                                }else{
                                    // 拼接新消息片段
                                    lastMsg.content += content;
                                }
                            }
                            // 打印消息
                            console.log("think",think);
                            console.log(content);
                            // 更新到底部
                            this.scrollToBottom();
                        }catch (e) {
                            console.error("解析单行 JSON 失败", e);
                        }
                    }
                }
            }
            else{
                this.$message.error("请输入内容");
            }
        },
    },
}