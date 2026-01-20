window.PageUtils={
    data(){
        return{
            // 流式和非流式切换
            isStream: true,
        }
    },
    methods:{
        // 格式化函数
        scrollToBottom() {
            this.$nextTick(() => {
                const container = document.getElementById('messages');
                container.scrollTop = container.scrollHeight;
            });
        },
        renderMarkdown(text) {
            const renderer = new marked.Renderer();
            // 只有当 isLearn 为 true 时，才应用自定义的代码块渲染逻辑
            if (this.isLearn) {
                renderer.code = (code, language) => {
                    const isPython = language === 'python';
                    // 对代码进行 URL 编码，避免引号、换行符破坏 HTML 结构
                    const encodedCode = encodeURIComponent(code);

                    return `
                        <div class="md-code-container">
                            <div class="md-code-header">
                                <span class="code-lang">${language || 'text'}</span>
                                ${isPython ? 
                                    `<button class="import-btn" 
                                        data-code="${encodedCode}" 
                                        onclick="importToEditor(this)">
                                        <i class="el-icon-download"></i> 导入编辑器
                                     </button>` : ''
                                }
                            </div>
                            <pre><code class="language-${language}">${code}</code></pre>
                        </div>
                    `;
                };
            }

            // 使用配置好的 renderer 解析 Markdown
            // 注意：如果 isLearn 为 false，renderer.code 保持默认行为
            const rawHtml = marked.parse(text, { renderer });

            // 只有在需要执行 onclick 逻辑时才保留该属性
            const sanitizeConfig = {
                ADD_ATTR: this.isLearn ? ['onclick'] : []
            };

            return DOMPurify.sanitize(rawHtml, sanitizeConfig);
        },
        // 页面响应相关
        handleCommand(command, id) {
            if (command === 'delete') {
                this.deleteMsg(id);
            }
        },
    },
}