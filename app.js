/* Prototype-only: vanilla JS hash router + local state */
(() => {
  const $ = (sel) => document.querySelector(sel);
  const main = $("#main");
  const topbarTitle = $("#topbarTitle");
  const topbarAction = $("#topbarAction");
  const toast = $("#toast");
  const badgeChats = $("#badgeChats");
  const tabbar = $("#tabbar");
  const appEl = $("#app");

  const nowHHMM = () => {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const hueFromId = (id) => {
    let h = 0;
    const s = String(id || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 360;
  };

  const avatarGradientStyle = (id) => {
    const h = hueFromId(id);
    const h2 = (h + 38) % 360;
    return `background: linear-gradient(135deg, hsla(${h}, 85%, 60%, .38), hsla(${h2}, 85%, 52%, .18));`;
  };

  const state = {
    authed: true,
    me: { name: "小策划", id: "me", status: "在线" },
    search: "",
    activeChatId: "c1",
    contacts: [
      { id: "u1", name: "产品同学", tag: "同事" },
      { id: "u2", name: "AI 算法", tag: "协作" },
      { id: "u3", name: "设计同学", tag: "同事" },
      { id: "u4", name: "客户支持", tag: "运营" },
    ],
    chats: [
      {
        id: "c1",
        peerId: "u2",
        title: "AI 算法",
        unread: 2,
        last: "内容安全模型这周能出离线评估吗？",
        time: "09:41",
        msgs: [
          { id: "m1", from: "u2", text: "可以，先给你一版阈值建议 + 误杀/漏放样本。", time: "09:36" },
          { id: "m2", from: "me", text: "好，我们原型里先放占位：图片/文本审核 + 申诉流程。", time: "09:38" },
          { id: "m3", from: "u2", text: "OK，另外反诈风控我建议 Phase2 接入。", time: "09:40" },
        ],
      },
      {
        id: "c2",
        peerId: "u3",
        title: "设计同学",
        unread: 0,
        last: "我按你给的流程画了会话/聊天页的组件。",
        time: "昨天",
        msgs: [
          { id: "m1", from: "u3", text: "我按你给的流程画了会话/聊天页的组件。", time: "昨天 18:12" },
          { id: "m2", from: "me", text: "太好了，把空态/错误态也一起补上。", time: "昨天 18:20" },
        ],
      },
      {
        id: "c3",
        peerId: "u1",
        title: "产品同学",
        unread: 1,
        last: "MVP 我们先不做朋友圈，对吗？",
        time: "周一",
        msgs: [
          { id: "m1", from: "u1", text: "MVP 我们先不做朋友圈，对吗？", time: "周一 10:02" },
          { id: "m2", from: "me", text: "对，先把单聊/通讯录/消息稳定性做扎实。", time: "周一 10:05" },
        ],
      },
    ],
  };

  const escapeHtml = (s) =>
    String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

  const setToast = (text, ms = 1800) => {
    toast.textContent = text;
    toast.hidden = false;
    window.clearTimeout(setToast._t);
    setToast._t = window.setTimeout(() => {
      toast.hidden = true;
    }, ms);
  };

  const setActiveTab = (tab) => {
    document.querySelectorAll(".tabbar__item").forEach((a) => {
      if (a.dataset.tab === tab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };

  const setTabbarVisible = (visible) => {
    if (!tabbar) return;
    tabbar.hidden = !visible;
    tabbar.style.display = visible ? "" : "none";
  };

  const setAppMode = (mode) => {
    if (!appEl) return;
    if (!mode) appEl.removeAttribute("data-mode");
    else appEl.setAttribute("data-mode", mode);
  };

  const parseRoute = () => {
    const hash = location.hash || "#/chats";
    const [path, qs] = hash.slice(1).split("?");
    const parts = path.split("/").filter(Boolean);
    const query = new URLSearchParams(qs || "");
    return { parts, query };
  };

  const requireAuth = (renderFn) => {
    if (!state.authed) {
      location.hash = "#/login";
      return;
    }
    renderFn();
  };

  const renderLogin = () => {
    topbarTitle.textContent = "登录";
    topbarAction.hidden = true;
    setActiveTab(null);
    setAppMode("login");
    setTabbarVisible(false);
    main.innerHTML = `
      <section class="card">
        <div class="card__header">
          <div class="card__title">欢迎回来</div>
          <div class="pill">原型演示</div>
        </div>
        <div class="card__body">
          <div class="hint">本原型不接真实后端；点击「一键进入」直接进入会话列表。</div>
          <div style="height:10px"></div>
          <label class="hint" for="phone">手机号</label>
          <input class="input" id="phone" inputmode="numeric" placeholder="例如 13800000000" />
          <div style="height:10px"></div>
          <div class="split">
            <div>
              <label class="hint" for="code">验证码</label>
              <input class="input" id="code" inputmode="numeric" placeholder="123456" />
            </div>
            <button class="btn" id="btnSendCode" type="button" style="margin-top:19px">获取验证码</button>
          </div>
          <div style="height:12px"></div>
          <button class="btn btn--primary" id="btnLogin" type="button" style="width:100%">一键进入</button>
          <div style="height:10px"></div>
          <div class="empty">
            <div><strong>占位：登录/安全策略</strong></div>
            <div class="hint" style="margin-top:6px">
              设备管理、二次验证、注册风控、黑产拦截、协议与隐私弹窗、未成年人模式。
            </div>
          </div>
        </div>
      </section>
    `;
    $("#btnSendCode").onclick = () => setToast("已发送验证码（演示）");
    $("#btnLogin").onclick = () => {
      state.authed = true;
      setToast("登录成功");
      location.hash = "#/chats";
    };
  };

  const renderChats = () => requireAuth(() => {
    setAppMode(null);
    setTabbarVisible(true);
    topbarTitle.textContent = "聊天";
    topbarAction.hidden = false;
    topbarAction.textContent = "＋";
    topbarAction.onclick = () => setToast("占位：发起群聊 / 添加朋友 / 扫一扫");
    setActiveTab("chats");

    const totalUnread = state.chats.reduce((sum, c) => sum + (c.unread || 0), 0);
    badgeChats.hidden = totalUnread <= 0;
    badgeChats.textContent = String(Math.min(totalUnread, 99));

    const renderChatRows = () => {
      const q = state.search.trim().toLowerCase();
      const filtered = state.chats.filter((c) => {
        if (!q) return true;
        return c.title.toLowerCase().includes(q) || c.last.toLowerCase().includes(q);
      });

      const html = filtered.length
        ? filtered
            .map((c) => {
              const peer = state.contacts.find((x) => x.id === c.peerId);
              const initials = (peer?.name || c.title || "?").slice(0, 1);
              return `
                <div class="row row--clickable" data-chat="${escapeHtml(c.id)}" role="button" tabindex="0">
                  <div class="avatar" aria-hidden="true">${escapeHtml(initials)}</div>
                  <div class="row__main">
                    <div class="row__title">${escapeHtml(c.title)}</div>
                    <div class="row__sub">${escapeHtml(c.last)}</div>
                  </div>
                  <div class="row__meta">
                    <div class="hint">${escapeHtml(c.time)}</div>
                    ${c.unread ? `<div class="pill" title="未读">${escapeHtml(String(c.unread))}</div>` : `<div class="hint"> </div>`}
                  </div>
                </div>
              `;
            })
            .join("")
        : `<div class="card__body"><div class="empty">没有匹配的会话（占位：服务端搜索 / 本地索引 / 高亮命中）</div></div>`;

      const list = $("#chatList");
      if (!list) return;
      list.innerHTML = html;

      list.querySelectorAll("[data-chat]").forEach((el) => {
        const go = () => {
          const chatId = el.getAttribute("data-chat");
          location.hash = `#/chat/${encodeURIComponent(chatId)}`;
        };
        el.addEventListener("click", go);
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") go();
        });
      });
    };

    main.innerHTML = `
      <section class="card">
        <div class="card__body">
          <div class="search">
            <input class="input" id="search" placeholder="搜索（联系人/聊天记录）" value="${escapeHtml(state.search)}" />
          </div>
          <div class="hint" style="margin-top:8px">提示：点一条会话进入聊天页；「发现/我」里有更多占位模块。</div>
        </div>
      </section>

      <section class="card" aria-label="会话列表">
        <div id="chatList"></div>
      </section>

      <section class="card">
        <div class="card__header">
          <div class="card__title">占位：MVP 后续能力</div>
          <div class="pill">Phase 2+</div>
        </div>
        <div class="card__body">
          <div class="kpi">
            <div class="kpi__item">
              <div class="kpi__value">群聊</div>
              <div class="kpi__label">群管理 / @ / 公告</div>
            </div>
            <div class="kpi__item">
              <div class="kpi__value">语音/视频</div>
              <div class="kpi__label">通话 / 语音转文字</div>
            </div>
            <div class="kpi__item">
              <div class="kpi__value">安全</div>
              <div class="kpi__label">内容审核 / 反诈风控</div>
            </div>
          </div>
        </div>
      </section>
    `;

    renderChatRows();

    const searchEl = $("#search");
    let t = 0;
    searchEl.oninput = (e) => {
      state.search = e.target.value;
      window.clearTimeout(t);
      t = window.setTimeout(renderChatRows, 80);
    };
  });

  const renderChatDetail = (chatId) => requireAuth(() => {
    setAppMode("chat");
    setTabbarVisible(false);
    const chat = state.chats.find((c) => c.id === chatId);
    if (!chat) {
      setToast("会话不存在");
      location.hash = "#/chats";
      return;
    }

    chat.unread = 0;
    state.activeChatId = chatId;

    topbarTitle.textContent = "聊天";
    topbarAction.hidden = false;
    topbarAction.textContent = "⋯";
    topbarAction.onclick = () => setToast("占位：聊天设置 / 查找聊天记录 / 清空 / 举报");
    setActiveTab("chats");

    const initials = chat.title.slice(0, 1);
    main.innerHTML = `
      <section class="card chat" aria-label="聊天窗口">
        <div class="chat__header">
          <button class="back" type="button" id="btnBack" aria-label="返回">‹</button>
          <div class="avatar" aria-hidden="true" style="width:36px;height:36px;border-radius:14px">${escapeHtml(initials)}</div>
          <div style="min-width:0">
            <div class="chat__title">${escapeHtml(chat.title)}</div>
            <div class="hint">占位：在线状态 / 免打扰 / 置顶</div>
          </div>
        </div>
        <div class="chat__msgs" id="chatMsgs">
          ${chat.msgs.map((m) => {
            const isMe = m.from === "me";
            const senderName = isMe ? state.me.name : chat.title;
            const senderId = isMe ? state.me.id : chat.peerId;
            return `
              <div class="msg ${isMe ? "msg--me" : ""}">
                <div class="avatar msg__avatar" aria-hidden="true" style="width:30px;height:30px;border-radius:12px;${avatarGradientStyle(senderId)}">${escapeHtml(senderName.slice(0,1))}</div>
                <div class="msg__stack">
                  <div class="msg__who">${escapeHtml(senderName)}${isMe ? "（我）" : ""}</div>
                  <div class="bubble">${escapeHtml(m.text)}</div>
                  <div class="msg__meta">${escapeHtml(m.time)}</div>
                </div>
              </div>
            `;
          }).join("")}
          <div class="empty" style="margin-top:12px">
            <div><strong>占位：消息能力</strong></div>
            <div class="hint" style="margin-top:6px">
              图片/视频/文件、引用回复、撤回、转发、已读回执策略、消息搜索、高亮与定位、端到端加密（可选）。
            </div>
          </div>
        </div>
        <form class="chat__composer" id="composer">
          <input class="input" id="msgInput" placeholder="输入消息（回车发送）" autocomplete="off" />
          <button class="btn" id="btnEmoji" type="button" aria-label="表情">🙂</button>
          <button class="btn btn--primary" id="btnSend" type="submit">发送</button>
        </form>
      </section>
    `;

    const scrollToBottom = () => {
      const box = $("#chatMsgs");
      box.scrollTop = box.scrollHeight;
    };

    $("#btnBack").onclick = () => (location.hash = "#/chats");
    $("#btnEmoji").onclick = () => setToast("占位：表情/贴纸/收藏表情");

    $("#composer").onsubmit = (e) => {
      e.preventDefault();
      const input = $("#msgInput");
      const text = input.value.trim();
      if (!text) return;
      chat.msgs.push({ id: `m${Date.now()}`, from: "me", text, time: nowHHMM() });
      chat.last = text;
      chat.time = nowHHMM();
      input.value = "";
      renderChatDetail(chatId);
      scrollToBottom();
    };

    scrollToBottom();
  });

  const renderContacts = () => requireAuth(() => {
    setAppMode(null);
    setTabbarVisible(true);
    topbarTitle.textContent = "通讯录";
    topbarAction.hidden = false;
    topbarAction.textContent = "＋";
    topbarAction.onclick = () => setToast("占位：添加朋友 / 扫一扫 / 手机联系人");
    setActiveTab("contacts");

    main.innerHTML = `
      <section class="card">
        <div class="card__header">
          <div class="card__title">快捷入口</div>
          <div class="pill">占位</div>
        </div>
        <div>
          <div class="row row--clickable" id="newFriends">
            <div class="avatar" aria-hidden="true">＋</div>
            <div class="row__main">
              <div class="row__title">新的朋友</div>
              <div class="row__sub">好友申请、验证、打招呼</div>
            </div>
          </div>
          <div class="row row--clickable" id="groups">
            <div class="avatar" aria-hidden="true">群</div>
            <div class="row__main">
              <div class="row__title">群聊</div>
              <div class="row__sub">我加入的群（占位）</div>
            </div>
          </div>
          <div class="row row--clickable" id="tags">
            <div class="avatar" aria-hidden="true">签</div>
            <div class="row__main">
              <div class="row__title">标签</div>
              <div class="row__sub">同事 / 家人 / 重要（占位）</div>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card__header">
          <div class="card__title">联系人</div>
          <div class="hint">共 ${state.contacts.length} 人</div>
        </div>
        <div>
          ${state.contacts.map((u) => `
            <div class="row row--clickable" data-contact="${escapeHtml(u.id)}" role="button" tabindex="0">
              <div class="avatar" aria-hidden="true">${escapeHtml(u.name.slice(0,1))}</div>
              <div class="row__main">
                <div class="row__title">${escapeHtml(u.name)}</div>
                <div class="row__sub">标签：${escapeHtml(u.tag)}（占位：备注/朋友圈权限）</div>
              </div>
              <div class="row__meta">
                <div class="pill">发消息</div>
              </div>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="card">
        <div class="card__body">
          <div class="empty">
            <div><strong>占位：关系链与隐私</strong></div>
            <div class="hint" style="margin-top:6px">
              通过手机号/二维码/名片/群聊添加；谁可以加我；黑名单；拉黑与举报；通讯录上传合规提示。
            </div>
          </div>
        </div>
      </section>
    `;

    $("#newFriends").onclick = () => setToast("占位：好友申请列表");
    $("#groups").onclick = () => setToast("占位：群聊列表");
    $("#tags").onclick = () => setToast("占位：标签管理");

    main.querySelectorAll("[data-contact]").forEach((el) => {
      const go = () => {
        const uid = el.getAttribute("data-contact");
        const existing = state.chats.find((c) => c.peerId === uid);
        if (existing) {
          location.hash = `#/chat/${encodeURIComponent(existing.id)}`;
          return;
        }
        const user = state.contacts.find((u) => u.id === uid);
        const newChat = {
          id: `c${Date.now()}`,
          peerId: uid,
          title: user?.name || "新联系人",
          unread: 0,
          last: "（新会话）",
          time: nowHHMM(),
          msgs: [{ id: "m1", from: "me", text: "你好～", time: nowHHMM() }],
        };
        state.chats.unshift(newChat);
        location.hash = `#/chat/${encodeURIComponent(newChat.id)}`;
      };
      el.addEventListener("click", go);
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") go();
      });
    });
  });

  const renderDiscover = () => requireAuth(() => {
    setAppMode(null);
    setTabbarVisible(true);
    topbarTitle.textContent = "发现";
    topbarAction.hidden = true;
    setActiveTab("discover");

    main.innerHTML = `
      <section class="card">
        <div class="card__header">
          <div class="card__title">功能入口（占位）</div>
          <div class="pill">Phase 3+</div>
        </div>
        <div>
          <div class="row row--clickable" id="moments">
            <div class="avatar" aria-hidden="true">圈</div>
            <div class="row__main">
              <div class="row__title">动态 / 朋友圈</div>
              <div class="row__sub">信息流、发布、点赞评论（占位）</div>
            </div>
          </div>
          <div class="row row--clickable" id="scan">
            <div class="avatar" aria-hidden="true">扫</div>
            <div class="row__main">
              <div class="row__title">扫一扫</div>
              <div class="row__sub">二维码加好友/进群/支付（占位）</div>
            </div>
          </div>
          <div class="row row--clickable" id="miniapp">
            <div class="avatar" aria-hidden="true">程</div>
            <div class="row__main">
              <div class="row__title">小程序 / 服务</div>
              <div class="row__sub">生态入口（占位：独立立项）</div>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card__body">
          <div class="empty">
            <div><strong>占位：AI 增值能力</strong></div>
            <div class="hint" style="margin-top:6px">
              会话摘要、待办提取、群聊重点、客服/官方号智能回复、图片 OCR、语音转文字。
            </div>
          </div>
        </div>
      </section>
    `;

    $("#moments").onclick = () => setToast("占位：动态信息流");
    $("#scan").onclick = () => setToast("占位：扫码");
    $("#miniapp").onclick = () => setToast("占位：小程序列表");
  });

  const renderMe = () => requireAuth(() => {
    setAppMode(null);
    setTabbarVisible(true);
    topbarTitle.textContent = "我";
    topbarAction.hidden = false;
    topbarAction.textContent = "⚙";
    topbarAction.onclick = () => setToast("占位：设置（隐私/通知/账号与安全）");
    setActiveTab("me");

    const unread = state.chats.reduce((sum, c) => sum + (c.unread || 0), 0);
    main.innerHTML = `
      <section class="card">
        <div class="row">
          <div class="avatar" aria-hidden="true">${escapeHtml(state.me.name.slice(0,1))}</div>
          <div class="row__main">
            <div class="row__title">${escapeHtml(state.me.name)}</div>
            <div class="row__sub">ID：${escapeHtml(state.me.id)} · 状态：${escapeHtml(state.me.status)}</div>
          </div>
          <div class="row__meta">
            <div class="pill">编辑</div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card__header">
          <div class="card__title">原型数据</div>
          <div class="hint">仅本地</div>
        </div>
        <div class="card__body">
          <div class="kpi">
            <div class="kpi__item">
              <div class="kpi__value">${state.contacts.length}</div>
              <div class="kpi__label">联系人</div>
            </div>
            <div class="kpi__item">
              <div class="kpi__value">${state.chats.length}</div>
              <div class="kpi__label">会话</div>
            </div>
            <div class="kpi__item">
              <div class="kpi__value">${unread}</div>
              <div class="kpi__label">未读</div>
            </div>
          </div>
          <div style="height:12px"></div>
          <div class="split">
            <button class="btn" id="btnReset" type="button">重置演示数据</button>
            <button class="btn btn--danger" id="btnLogout" type="button">退出登录</button>
          </div>
          <div style="height:10px"></div>
          <div class="empty">
            <div><strong>占位：账号与安全</strong></div>
            <div class="hint" style="margin-top:6px">
              登录设备、风险提示、冻结/解封、申诉、消息同步与漫游、数据导出与注销。
            </div>
          </div>
        </div>
      </section>
    `;

    $("#btnLogout").onclick = () => {
      state.authed = false;
      setToast("已退出");
      location.hash = "#/login";
    };
    $("#btnReset").onclick = () => {
      location.reload();
    };
  });

  const renderNotFound = () => {
    topbarTitle.textContent = "页面不存在";
    topbarAction.hidden = true;
    setAppMode(null);
    setTabbarVisible(false);
    main.innerHTML = `<section class="card"><div class="card__body"><div class="empty">404（占位：兜底路由）</div></div></section>`;
  };

  const render = () => {
    const { parts } = parseRoute();
    const [p1, p2] = parts;

    if (!state.authed && p1 !== "login") {
      renderLogin();
      return;
    }

    switch (p1) {
      case "login":
        state.authed = false;
        renderLogin();
        break;
      case "chats":
      case "":
        renderChats();
        break;
      case "chat":
        renderChatDetail(p2 || state.activeChatId);
        break;
      case "contacts":
        renderContacts();
        break;
      case "discover":
        renderDiscover();
        break;
      case "me":
        renderMe();
        break;
      default:
        renderNotFound();
    }
  };

  window.addEventListener("hashchange", render);
  window.addEventListener("DOMContentLoaded", () => {
    if (!location.hash) location.hash = "#/chats";
    render();
  });
})();
