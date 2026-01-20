window.PythonLearn={
    data(){
        return{
            // 主题
            isDark: false, // 默认明亮模式
            // Python 相关数据
            editor: null,
            output: "",
            loading: true,
            loadingAnswer: false,
            // 消息相关
            // 用于存储附带的上下文信息
            attachedContext: "",
            // 用于显示的标签文本（例如 "@当前代码"）
            attachedLabel: "",
        }
    },
    methods:{
        // === Python 方法 ===
        async initPyodide() {
            try {
                const py = await loadPyodide({ indexURL: "../static/pyodide/" });
                pyodideInstance = Object.freeze(py);
                const vm = this;
                // 标准输出捕获
                pyodideInstance.setStdout({ batched: (str) => { vm.output += str + "\n"; } });
                // 错误输出捕获
                pyodideInstance.setStderr({ batched: (str) => { vm.output += str + "\n"; } });
                this.loading = false;
            } catch (err) {
                this.output += "Python 环境加载失败: " + err;
            }
        },
        async runPython() {
            if (!pyodideInstance) return;
            const code = this.editor.getValue();
            this.output = "";
            const hasPlot = code.includes("matplotlib") || code.includes("plt.");
            if (hasPlot) {
                this.plotVisible = true;
                await this.$nextTick();
                try {
                    pyodideInstance.canvas.setCanvasHost(document.getElementById('matplotlib-target'));
                } catch(e) {}
            }
            try {
                await pyodideInstance.loadPackagesFromImports(code);
                await pyodideInstance.runPythonAsync(code);
                if (hasPlot) {
                    this.movePlotToContainer();
                }
            } catch (err) {
                this.output += err;
            }
        },
        movePlotToContainer() {
            /* 从 body 中提取 python 绘图的 dom 元素到指定位置，并处理自适应 */
            setTimeout(() => {
                const target = document.getElementById('matplotlib-target');
                // Matplotlib 在 Pyodide 中生成的通常是带 inline-block 样式的 div
                const dynamicPlots = document.querySelectorAll('body > div[style*="inline-block"]');

                dynamicPlots.forEach(plot => {
                    // 确保是 Matplotlib 的绘图容器
                    if (plot.querySelector('.mpl-canvas') || plot.querySelector('.mpl-toolbar')) {
                        target.innerHTML = ""; // 清空容器
                        target.appendChild(plot);
                        // 处理外层 Wrapper
                        // Matplotlib 默认生成的 div 带有 style="width: 640px; ..."，我们需要覆盖它
                        plot.style.width = "100%";
                        plot.style.maxWidth = "100%";
                        plot.style.height = "auto";
                        plot.style.display = "flex";
                        plot.style.flexDirection = "column";
                        plot.style.alignItems = "center"; // 让图片在弹窗中居中
                        plot.style.boxSizing = "border-box";

                        // 处理内部 Canvas
                        const canvas = plot.querySelector('canvas.mpl-canvas');
                        if (canvas) {
                            // 强制 Canvas 宽度不超过容器，高度自动保持比例
                            canvas.style.maxWidth = "100%";
                            canvas.style.height = "auto";
                            // 如果你想让图片强制拉伸填满弹窗（可能会模糊），取消下面这行的注释：
                            // canvas.style.width = "100%";

                            // 移除 Canvas 可能存在的绝对定位或干扰布局的属性
                            canvas.style.position = "static";
                        }

                        // 处理工具栏
                        const toolbar = plot.querySelector('.mpl-toolbar');
                        if (toolbar) {
                            toolbar.style.maxWidth = "100%";
                            toolbar.style.overflowX = "auto"; // 如果工具栏按钮太多，允许横向滚动
                        }
                        console.log("绘图容器已成功搬运并执行自适应处理");
                    }
                });
            }, 150); // 稍微增加延时，确保 Pyodide DOM 渲染完全
        },
        handlePlotClose() {
            const target = document.getElementById('matplotlib-target');
            if (target) {
                target.innerHTML = "";
            }
            // 强制清理可能残留在 body 下的孤儿节点
            const orphanPlots = document.querySelectorAll('body > div[style*="inline-block"]');
            orphanPlots.forEach(p => {
                if (p.querySelector('.mpl-canvas')) p.remove();
            });
            try {
                // 重置 Python 端的绘图状态
                pyodideInstance.runPython(`
                    import matplotlib.pyplot as plt
                    plt.close('all')
                `);
            } catch (e) {}
            this.plotVisible = false;
        },
        // 代码ai相关
        // 仅引用代码
        attachCodeContext() {
            if (!this.editor) return;
            const code = this.editor.getValue();
            if (!code.trim()) {
                this.$message.warning("代码编辑器为空");
                return;
            }
            // 构造上下文 Prompt，使用 Markdown 包裹
            this.attachedContext = `Here is my Python code:\n\`\`\`python\n${code}\n\`\`\`\n\n`;
            this.attachedLabel = "@当前代码";
            // 自动让输入框获得焦点
            this.$message.success("已引用代码，请输入你的问题");
        },
        // 引用代码 + 运行结果
        attachFullContext() {
            if (!this.editor) return;
            const code = this.editor.getValue();
            // 简单的处理，防止 output 为空时显示 undefined
            const outputContent = this.output || "（无输出）";
            this.attachedContext = `Here is my Python code:\n\`\`\`python\n${code}\n\`\`\`\n\nAnd here is the execution result:\n\`\`\`text\n${outputContent}\n\`\`\`\n\n`;
            this.attachedLabel = "@代码与运行结果";
            this.$message.success("已引用代码和运行结果");
        },
        // 清除引用的上下文
        clearContext() {
            this.attachedContext = "";
            this.attachedLabel = "";
        },
        // 使用自定义handleSend
        async handleSendCode(){
            if (this.loadingAnswer) return;
            // 拼接最终发送给 AI 的内容
            // 如果有挂载内容，放在最前面
            let finalMessage = this.content;
            if (this.attachedContext) {
                finalMessage = this.attachedContext + "User Question: " + this.content;
            }
            if (!finalMessage.trim()) {
                this.$message.warning("请输入内容");
                return;
            }
            // 将finalMessage同步到content进行发送
            this.content = finalMessage;
            // 根据开关状态调用不同的方法
            if (this.isStream) {
                await this.sendMessageStream(); // 执行流式逻辑
            } else {
                this.sendMessageNoStream(); // 执行普通逻辑
            }
        },
        // 菜单
        handleTopicSelect(item) {
            const topic = item.label;
            const detail = item.detail;

            // 开启新对话：清空消息列表
            this.newChat();
            this.$message.info(`正在开启关于【${topic}】的学习对话`);
            // 构造学习提示词（附着在 content 上）
            const learningPrompt = `我想学习 Python 的「${topic}」部分（${detail}）。\n\n请为我讲解核心概念，并提供一个可以在左侧编辑器中运行的简单示例代码。`;
            // 将内容填入输入框
            this.content = learningPrompt;
            // 调用 handleSend 方法开始对话
            // 使用 nextTick 确保数据更新后触发
            this.$nextTick(() => {
                this.handleSend();
            });
        },

        // 简单的用户菜单处理
        handleUserCommand(command) {
            if(command === 'logout') this.logOut();
            if(command === 'avatar') this.changeAvatarDialogVisible = true;
        },
        goToChat() {
            // 使用 location.href 进行页面跳转
            location.href = "/goChat/";
        },
        toggleTheme() {
            this.isDark = !this.isDark;

            // 1. 切换页面 body 的 class
            if (this.isDark) {
                document.body.classList.add('dark-mode');
            } else {
                document.body.classList.remove('dark-mode');
            }
            // 2. 关键修改点：明亮模式改用 'default' (这是自带的白色主题)
            const themeName = this.isDark ? 'dracula' : 'default';
            this.editor.setOption('theme', themeName);

            localStorage.setItem('theme', this.isDark ? 'dark' : 'light');
        },
    },
}