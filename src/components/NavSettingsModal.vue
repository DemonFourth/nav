<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="show" class="nav-settings-overlay" :class="{ 'slider-active': sliderActive }" @click="handleClose">
        <div class="nav-settings-modal" @click.stop>
          <aside class="settings-sidebar" :class="{ collapsed: sidebarCollapsed }">
            <div class="sidebar-header">
              <span class="sidebar-title">设置</span>
              <button class="collapse-btn" @click="toggleSidebarCollapsed" :title="sidebarCollapsed ? '展开侧栏' : '折叠侧栏'">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16">
                  <path v-if="!sidebarCollapsed" d="M15 18l-6-6 6-6"/>
                  <path v-else d="M9 18l6-6-6-6"/>
                </svg>
              </button>
            </div>
            <nav class="sidebar-nav">
              <button
                v-for="tab in tabs"
                :key="tab.id"
                class="nav-tab-btn"
                :class="{ active: activeTab === tab.id }"
                @click="activeTab = tab.id"
              >
                <span v-html="tab.icon"></span>
                {{ tab.name }}
              </button>
            </nav>
          </aside>

          <button class="modal-close-btn" @click="handleClose" title="关闭设置">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="16" height="16">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>

          <main class="settings-content" :class="{ 'content-flush': activeTab === 'menu' }" ref="settingsContentRef">
            <!-- Appearance -->
            <div v-show="activeTab === 'appearance'" class="tab-panel">
              <div class="panel-header">
                <h2 class="panel-title">外观</h2>
                <p class="panel-desc">自定义主题、壁纸和卡片样式</p>
              </div>
              <div class="settings-grid">
                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                    </svg>
                    主题
                  </div>
                  <div class="theme-selector">
                    <button
                      v-for="mode in themeModes"
                      :key="mode.value"
                      class="theme-btn"
                      :class="{ active: themeMode === mode.value }"
                      @click="setThemeMode(mode.value)"
                    >
                      {{ mode.label }}
                    </button>
                  </div>
                </div>

                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2"/>
                    </svg>
                    卡片样式
                  </div>
                  <div class="slider-row" style="margin-bottom:14px;">
                    <span class="slider-label">毛玻璃</span>
                    <input
                      type="range" min="0" max="20"
                      :value="navCardBlur"
                      @mousedown="sliderActive = true"
                      @touchstart="sliderActive = true"
                      @mouseup="sliderActive = false"
                      @touchend="sliderActive = false"
                      @mouseleave="sliderActive = false"
                      @input="e => setNavCardBlur(Number(e.target.value))"
                    />
                    <span class="slider-value">{{ navCardBlur }}px</span>
                  </div>
                  <div class="slider-row">
                    <span class="slider-label">透明度</span>
                    <input
                      type="range" min="0" max="100"
                      :value="navCardOpacity"
                      @mousedown="sliderActive = true"
                      @touchstart="sliderActive = true"
                      @mouseup="sliderActive = false"
                      @touchend="sliderActive = false"
                      @mouseleave="sliderActive = false"
                      @input="e => setNavCardOpacity(Number(e.target.value))"
                    />
                    <span class="slider-value">{{ navCardOpacity }}%</span>
                  </div>
                </div>

                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>
                    </svg>
                    界面
                  </div>
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-name">显示搜索</div>
                      <div class="toggle-desc">显示搜索栏</div>
                    </div>
                    <label class="toggle-switch">
                      <input type="checkbox" :checked="showSearch" @change="toggleSearch" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-name">隐藏空分类</div>
                      <div class="toggle-desc">折叠没有书签的分类</div>
                    </div>
                    <label class="toggle-switch">
                      <input type="checkbox" :checked="hideEmptyCategories" @change="toggleHideEmptyCategories" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-name">公共模式</div>
                      <div class="toggle-desc">书签对外公开可见</div>
                    </div>
                    <label class="toggle-switch">
                      <input type="checkbox" :checked="publicMode" @change="togglePublicMode" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-name">书签死链检测</div>
                      <div class="toggle-desc">关闭后不自动检测，也不显示卡片圆点</div>
                    </div>
                    <label class="toggle-switch">
                      <input type="checkbox" :checked="checksEnabled" @change="setEnabled($event.target.checked)" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                </div>

                <div v-if="showSearch" class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <circle cx="11" cy="11" r="7"/>
                      <path d="M21 21l-4.3-4.3"/>
                    </svg>
                    搜索引擎
                  </div>
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-name">显示外部搜索引擎</div>
                      <div class="toggle-desc">关闭后搜索框只保留「站内」</div>
                    </div>
                    <label class="toggle-switch">
                      <input type="checkbox" :checked="enabledSearchEnginesPanel" @change="toggleSearchEnginesPanel" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                  <div v-if="enabledSearchEnginesPanel" class="engine-check-list">
                    <label v-for="engine in SEARCH_ENGINES" :key="engine.id" class="engine-check-item">
                      <input
                        type="checkbox"
                        :checked="enabledEngines.includes(engine.id)"
                        @change="toggleEngine(engine.id)"
                      />
                      <img
                        :src="engine.icon"
                        alt=""
                        class="engine-check-icon"
                        @error="e => (e.target.style.visibility = 'hidden')"
                      />
                      <span>{{ engine.name }}</span>
                    </label>
                  </div>
                </div>

                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>
                    </svg>
                    壁纸
                  </div>
                  <div class="toggle-row">
                    <div class="toggle-info">
                      <div class="toggle-name">随机壁纸</div>
                      <div class="toggle-desc">自动从 API 获取</div>
                    </div>
                    <label class="toggle-switch">
                      <input type="checkbox" :checked="randomWallpaper" @change="handleRandomWallpaperToggle" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                    <div v-if="randomWallpaper">
                      <div class="input-with-btn" style="margin-top:10px;">
                        <div class="history-input-wrap" style="flex:1;">
                          <input
                            type="text"
                            class="setting-input"
                            :value="wallpaperApi"
                            placeholder="输入壁纸 API 地址"
                            @change="e => updateWallpaperApi(e.target.value)"
                            @focus="showApiHistory = true"
                            @blur="onApiHistoryBlur"
                          />
                          <div v-if="showApiHistory && wallpaperApiHistory.length > 0" class="history-dropdown">
                            <div
                              v-for="(item, i) in wallpaperApiHistory"
                              :key="i"
                              class="history-item"
                              @mousedown.prevent="selectApiHistory(item)"
                            >
                              {{ item }}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="api-examples">
                        <button class="example-api-btn" @click="updateWallpaperApi('https://api.paugram.com/wallpaper/')">Paugram 壁纸 API</button>
                        <button class="example-api-btn" @click="updateWallpaperApi('https://picsum.photos/1920/1080')">Lorem Picsum</button>
                      </div>
                    </div>
                    <div class="section-divider"></div>
                  <div class="toggle-row" style="border-top:none;padding-bottom:4px;">
                    <div class="toggle-info">
                      <div class="toggle-name">自定义壁纸</div>
                      <div class="toggle-desc">手动输入壁纸图片 URL</div>
                    </div>
                  </div>
                  <div class="input-with-btn" style="margin-top:0;">
                    <div class="history-input-wrap" style="flex:1;">
                      <input
                        type="text"
                        class="setting-input"
                        :value="navWallpaper"
                        placeholder="输入自定义壁纸 URL"
                        :disabled="randomWallpaper"
                        @change="e => handleNavWallpaperChange(e.target.value)"
                        @focus="showWallpaperHistory = true"
                        @blur="onWallpaperHistoryBlur"
                      />
                      <div v-if="showWallpaperHistory && navWallpaperHistory.length > 0" class="history-dropdown">
                        <div
                          v-for="(item, i) in navWallpaperHistory"
                          :key="i"
                          class="history-item"
                          @mousedown.prevent="selectWallpaperHistory(item)"
                        >
                          {{ item }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    自定义内容
                  </div>
                  <div style="display:flex;flex-direction:column;gap:10px;">
                    <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px;">
                      <div class="avatar-preview" @click="triggerAvatarUpload">
                        <img v-if="avatarUrl" :src="avatarUrl" alt="avatar" />
                        <div v-else class="avatar-placeholder">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                            <circle cx="12" cy="7" r="4"/>
                          </svg>
                        </div>
                      </div>
                      <input ref="avatarInput" type="file" accept="image/*" style="display:none" @change="handleAvatarChange" />
                      <div>
                        <div class="toggle-name">头像</div>
                        <div class="toggle-desc">点击上传自定义头像，图片大小不超过 2MB</div>
                      </div>
                      <button v-if="avatarUrl" class="btn-sm" style="color:#f87171;margin-left:auto;" @click="clearAvatar">移除</button>
                    </div>
                    <div class="section-divider"></div>
                    <input
                      type="text"
                      class="setting-input"
                      :value="customTitle"
                      placeholder="导航站"
                      @change="e => updateCustomTitle(e.target.value)"
                    />
                    <textarea
                      class="setting-input"
                      :value="footerContent"
                      placeholder="页脚内容（支持 HTML）"
                      rows="2"
                      @change="e => updateFooterContent(e.target.value)"
                    ></textarea>
                  </div>
                </div>

                <div class="setting-card full-width">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                    </svg>
                    图标获取设置
                  </div>
                  <div class="input-label" style="margin-bottom:4px;">图标源（按优先级依次尝试）</div>
                  <div class="icon-sources-list">
                    <div
                      v-for="(source, index) in iconSources"
                      :key="source.id"
                      class="icon-source-item"
                    >
                      <div class="source-controls">
                        <button
                          class="move-btn"
                          @click="moveIconSource(source.id, 'up')"
                          :disabled="index === 0"
                          title="上移"
                        >↑</button>
                        <button
                          class="move-btn"
                          @click="moveIconSource(source.id, 'down')"
                          :disabled="index === iconSources.length - 1"
                          title="下移"
                        >↓</button>
                      </div>
                      <div class="source-info">
                        <span class="source-name">{{ source.name }}</span>
                        <span class="source-url">{{ source.url }}</span>
                      </div>
                      <label class="toggle-switch" title="启用/停用">
                        <input
                          type="checkbox"
                          :checked="source.enabled"
                          @change="toggleIconSourceEnabled(source.id)"
                        />
                        <span class="toggle-slider"></span>
                      </label>
                      <label class="larger-checkbox" title="添加 ?larger=true 参数">
                        <input
                          type="checkbox"
                          :checked="source.useLarger"
                          @change="toggleIconSourceLarger(source.id)"
                        />
                        <span>larger</span>
                      </label>
                      <button class="delete-btn" @click="removeIconSource(source.id)" title="删除">×</button>
                    </div>
                  </div>

                  <div v-if="showAddSource" class="add-source-form">
                    <input
                      v-model="newSourceName"
                      type="text"
                      class="setting-input"
                      placeholder="源名称（如：My Source）"
                    />
                    <input
                      v-model="newSourceUrl"
                      type="text"
                      class="setting-input"
                      placeholder="URL，使用 {domain} 或 {origin} 作为占位符"
                      @keyup.enter="handleAddSource"
                    />
                    <div class="add-source-hint">占位符说明：{domain} = 域名，{origin} = 网站origin</div>
                    <div class="add-source-buttons">
                      <button class="text-btn" @click="showAddSource = false">取消</button>
                      <button class="btn-primary-sm" @click="handleAddSource">添加</button>
                    </div>
                  </div>
                  <button v-if="!showAddSource" class="add-source-btn" @click="showAddSource = true">+ 添加新源</button>

                  <button class="batch-clear-icon-btn" @click="handleClearAllIcons">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                      <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    </svg>
                    清除全部书签图标
                  </button>

                  <div class="section-divider" style="margin:16px 0;"></div>
                  <div class="input-label" style="margin-bottom:4px;">代理设置</div>
                  <input
                    type="text"
                    class="setting-input"
                    :value="proxyUrl"
                    placeholder="代理地址（如 https://proxy.example.com/icon）"
                    style="margin-bottom:10px;"
                    @change="e => updateProxyUrl(e.target.value)"
                  />
                  <div class="input-label" style="margin-bottom:4px;">测试图标源</div>
                  <div class="input-with-btn">
                    <input
                      v-model="testDomain"
                      type="text"
                      class="setting-input"
                      placeholder="测试域名（如 google.com）"
                      @keyup.enter="handleTestAll"
                    />
                    <button class="btn-primary-sm" @click="handleTestAll" :disabled="isTesting || !testDomain.trim()">
                      {{ isTesting ? '测试中...' : '测试' }}
                    </button>
                  </div>
                  <div v-if="testResults.length > 0" style="margin-top:12px;overflow-x:auto;">
                    <table class="test-table">
                      <thead>
                        <tr>
                          <th>源</th>
                          <th>图标</th>
                          <th>直连</th>
                          <th v-if="proxyUrl">代理</th>
                          <th>URL</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="result in testResults" :key="result.id">
                          <td class="source-name">
                            {{ result.name }}
                            <span v-if="!result.enabled" class="status-disabled">(未启用)</span>
                          </td>
                          <td>
                            <span v-if="!getPreferredIcon(result)" class="status-disabled">&minus;</span>
                            <span v-else class="test-icon-cell">
                              <img
                                v-if="getPreferredIcon(result).url"
                                :src="getPreferredIcon(result).url"
                                :width="getPreferredIcon(result).width || 16"
                                :height="getPreferredIcon(result).height || 16"
                                class="test-icon-preview"
                                @error="e => e.target.style.display = 'none'"
                                alt=""
                              />
                              <span class="test-icon-tag">{{ getPreferredIcon(result).tag }}</span>
                            </span>
                          </td>
                          <td>
                            <span v-if="!result.enabled" class="status-disabled">&minus;</span>
                            <span v-else-if="result.direct.loading" class="status-loading">测试中...</span>
                            <span v-else-if="result.direct.success" class="status-ok">{{ result.direct.size }} {{ result.direct.duration }}ms</span>
                            <span v-else class="status-fail">失败</span>
                          </td>
                          <td v-if="proxyUrl">
                            <span v-if="result.proxy.loading" class="status-loading">测试中...</span>
                            <span v-else-if="result.proxy.success" class="status-ok">{{ result.proxy.size }} {{ result.proxy.duration }}ms</span>
                            <span v-else-if="result.proxy.testedUrl" class="status-fail">失败</span>
                            <span v-else class="status-disabled">&minus;</span>
                          </td>
                          <td class="url-cell">{{ result.direct.testedUrl }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            <!-- Data -->
            <div v-show="activeTab === 'data'" class="tab-panel">
              <div class="panel-header">
                <h2 class="panel-title">数据管理</h2>
                <p class="panel-desc">导入、导出、备份和管理书签</p>
              </div>
              <div class="settings-grid">
                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                    操作
                  </div>
                  <div class="action-row" @click="$emit('action', 'importExport')">
                    <div class="action-info">
                      <div class="action-name">导入 / 导出</div>
                      <div class="action-desc">备份或恢复书签数据</div>
                    </div>
                    <span class="action-arrow">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </span>
                  </div>
                  <div class="action-row" @click="$emit('action', 'backup')">
                    <div class="action-info">
                      <div class="action-name">云备份</div>
                      <div class="action-desc">同步数据到云端</div>
                    </div>
                    <span class="action-arrow">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </span>
                  </div>
                  <div class="action-row" :style="{ opacity: emptyCategoryCount === 0 ? 0.5 : 1 }" @click="emptyCategoryCount > 0 && $emit('action', 'cleanupEmptyCategories')">
                    <div class="action-info">
                      <div class="action-name">清空空分类</div>
                      <div class="action-desc">{{ emptyCategoryCount > 0 ? `当前有 ${emptyCategoryCount} 个空分类` : '暂无空分类' }}</div>
                    </div>
                    <span class="action-arrow">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </span>
                  </div>
                </div>

                <div class="setting-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                    </svg>
                    统计
                  </div>
                  <div class="stats-bento">
                    <div class="stat-block">
                      <div class="stat-number"><span class="accent">{{ totalBookmarks }}</span></div>
                      <div class="stat-label">总书签</div>
                    </div>
                    <div class="stat-block">
                      <div class="stat-number">{{ privateBookmarks }}</div>
                      <div class="stat-label">私密</div>
                    </div>
                    <div class="stat-block">
                      <div class="stat-number">{{ categories.length }}</div>
                      <div class="stat-label">分类</div>
                    </div>
                    <div class="stat-block">
                      <div class="stat-number">{{ emptyCategoryCount }}</div>
                      <div class="stat-label">空分类</div>
                    </div>
                  </div>
                </div>

                <div class="setting-card full-width">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                    </svg>
                    隐私分类检查
                  </div>
                  <div v-if="!isAuthenticated" class="privacy-check-empty">登录状态已失效，请重新登录</div>
                  <div v-else-if="privacyCheckItems.length === 0" class="privacy-check-empty">未发现异常</div>
                  <template v-else>
                    <div class="privacy-check-summary">
                      发现 <strong>{{ privacyCheckItems.length }}</strong> 条公开书签位于隐私分类
                    </div>
                    <div class="privacy-check-list">
                      <button
                        v-for="item in privacyCheckItems"
                        :key="item.id"
                        type="button"
                        class="privacy-check-item"
                        @click="openBookmarkEdit(item)"
                      >
                        <span class="privacy-check-name">{{ item.name }}</span>
                        <span class="privacy-check-cat">{{ getCategoryPathForBookmark(item.category_id) }}</span>
                      </button>
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <!-- Menu -->
            <div v-show="activeTab === 'menu'" class="tab-panel menu-tab">
              <MenuSettings ref="menuSettingsRef" @migrate-bookmarks="handleMigrateCategoryBookmarks" />
            </div>

            <!-- Bookmark Tab -->
            <div v-if="activeTab === 'bookmark'" class="tab-panel bookmark-tab">
              <div class="panel-header panel-header-row bookmark-panel-header">
                <div class="panel-header-text">
                  <h2 class="panel-title">书签管理</h2>
                  <p class="panel-desc">共 {{ bookmarks.length }} 个书签</p>
                </div>
                <div class="bookmark-header-actions">
                  <select
                    v-model="bookmarkSort"
                    class="bookmark-sort-select"
                    aria-label="书签排序"
                  >
                    <option value="default">默认排序</option>
                    <option value="clicks">打开次数</option>
                    <option value="recent">最近打开</option>
                  </select>
                  <label class="bookmark-unused-toggle">
                    <input type="checkbox" v-model="bookmarkUnusedOnly" />
                    从未打开
                  </label>
                  <button class="btn-primary-sm" @click="openBookmarkAdd">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg>
                    新增
                  </button>
                </div>
              </div>
              <div v-if="hasExtension" class="link-health-bar">
                <span class="link-health-stat">
                  已检测 {{ linkHealthSummary.checked }}/{{ linkHealthSummary.total }}
                  <span class="link-health-sep">·</span>
                  <span class="link-health-dot" style="background: var(--success)"></span>
                  可访问 {{ linkHealthSummary.ok }}
                  <span class="link-health-sep">·</span>
                  <span class="link-health-dot" style="background: var(--text-tertiary)"></span>
                  待确认 {{ linkHealthSummary.unsure }}
                  <span class="link-health-sep">·</span>
                  <span class="link-health-dot" style="background: var(--error)"></span>
                  已失效 {{ linkHealthSummary.dead }}
                  <span class="link-health-sep">·</span>
                  <span class="link-health-when">{{ linkHealthSummary.lastCheckedAt ? '最近检测 ' + formatCheckedAt(linkHealthSummary.lastCheckedAt) : '尚未检测' }}</span>
                </span>
                <div class="link-health-actions">
                  <button
                    v-for="opt in linkHealthFilters"
                    :key="opt.value"
                    class="link-health-chip"
                    :class="{ active: linkHealthFilter === opt.value }"
                    @click="linkHealthFilter = opt.value"
                  >{{ opt.label }}</button>
                  <button class="btn-secondary-sm" @click="recheckVisible">重新检测</button>
                </div>
              </div>
              <div v-else class="link-health-bar">
                <button class="btn-secondary-sm" @click="showLinkHealthInstall = true">
                  死链检测 · 需安装扩展
                </button>
              </div>
              <div v-if="hasExtension && linkHealthLastError" class="link-health-error">
                {{ linkHealthLastError }}
              </div>
              <div class="bookmark-toolbar elevated">
                <div class="bookmark-search-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                    <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
                  </svg>
                  <input
                    v-model="bookmarkSearch"
                    type="text"
                    class="bookmark-search-input"
                    placeholder="搜索书签..."
                  />
                  <button
                    v-if="bookmarkSearch"
                    type="button"
                    class="bookmark-search-clear"
                    aria-label="清除搜索"
                    @mousedown.prevent
                    @click="clearBookmarkSearch"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                  </button>
                  <div class="search-field-wrap" ref="bmSearchFieldRef">
                    <button ref="bmSearchFieldBtnRef" class="search-field-btn" :class="{ active: bookmarkSearchField !== 'all' }" @click="openBmFieldDropdown" :title="'搜索范围: ' + (SEARCH_FIELD_OPTIONS.find(o => o.value === bookmarkSearchField)?.label || '全部字段')">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 3v18M3 12h18"/>
                        <circle cx="10" cy="10" r="3"/>
                        <circle cx="14" cy="14" r="3"/>
                      </svg>
                      <span class="search-field-label">{{ SEARCH_FIELD_OPTIONS.find(o => o.value === bookmarkSearchField)?.label }}</span>
                    </button>
                    <Teleport to="body">
                      <Transition name="dropdown">
                        <div v-if="bookmarkSearchFieldOpen" ref="bmSearchFieldDropdownRef" class="search-field-dropdown" :style="bmDropdownStyle">
                          <div
                            v-for="opt in SEARCH_FIELD_OPTIONS"
                            :key="opt.value"
                            class="search-field-option"
                            :class="{ active: bookmarkSearchField === opt.value }"
                            @click="bookmarkSearchField = opt.value; bookmarkSearchFieldOpen = false"
                          >
                            <span class="field-radio" :class="{ checked: bookmarkSearchField === opt.value }"></span>
                            {{ opt.label }}
                          </div>
                        </div>
                      </Transition>
                    </Teleport>
                  </div>
                </div>
                <div class="custom-select-filter" :class="{ open: filterSelectOpen }" ref="filterSelectRef">
                  <input
                    ref="filterCategoryInputRef"
                    v-model="filterCategoryQuery"
                    type="search"
                    class="filter-select-input"
                    :class="{ 'has-value': filterCategoryQuery }"
                    placeholder="全部分类"
                    name="category-filter-search"
                    autocomplete="new-password"
                    spellcheck="false"
                    @focus="openFilterSelect"
                    @input="handleFilterInput"
                    @click="filterSelectOpen = true"
                    @keydown.enter="commitFilterInput"
                    @keydown.esc.stop.prevent="closeFilterSelect({ resetEmpty: false })"
                    @blur="closeFilterSelect()"
                  />
                  <button
                    v-if="filterCategoryQuery"
                    type="button"
                    class="filter-select-clear"
                    aria-label="清除分类筛选"
                    @mousedown.prevent
                    @click="clearFilterInput"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                  </button>
                  <svg class="filter-select-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M6 9l6 6 6-6"/>
                  </svg>
                  <div v-if="filterSelectOpen" class="filter-select-dropdown">
                    <div
                      v-for="cat in filteredFilterCategories"
                      :key="cat.id"
                      class="filter-select-option"
                      :class="{ active: bookmarkCategoryFilter === cat.id }"
                      @mousedown.prevent="selectFilterCategory(cat.id)">
                      {{ cat.displayName }}
                    </div>
                    <div v-if="filteredFilterCategories.length === 0" class="filter-select-empty">
                      没有匹配的分类
                    </div>
                  </div>
                </div>
              </div>
              <div class="bookmark-list" ref="bookmarkListRef">
                <template v-for="row in renderedBookmarkRows" :key="row.key">
                  <div v-if="row.type === 'header'" class="bookmark-group-header">
                    <div class="group-header-left">
                      <span class="group-header-bar"></span>
                      <span class="group-header-name">{{ row.name }}</span>
                      <span class="group-header-count">{{ row.count }}</span>
                    </div>
                  </div>
                  <div
                    v-else
                    class="bookmark-item"
                    :class="{ selected: selectedBookmarks.has(row.bm.id) }"
                  >
                    <input
                      type="checkbox"
                      :checked="selectedBookmarks.has(row.bm.id)"
                      @change="toggleBookmarkSelection(row.bm.id)"
                      class="bookmark-checkbox"
                    />
                    <div class="bookmark-icon">
                      <LazyIcon v-if="row.bm.url && getIconUrl(row.bm)" :size="24">
                        <img
                          :src="getIconUrl(row.bm)"
                          alt=""
                          @error="handleIconError(row.bm)"
                        />
                      </LazyIcon>
                      <div v-else class="letter-icon">{{ row.bm.name.charAt(0) }}</div>
                    </div>
                    <div class="bookmark-info">
                      <div class="bookmark-name">{{ row.bm.name }}</div>
                      <div class="bookmark-meta-line">
                        <span
                          v-if="hasExtension && checksEnabled"
                          class="link-health-dot bookmark-link-dot"
                          :style="{ background: linkStateMeta(stateOf(row.bm.url)).color }"
                          aria-hidden="true"
                        ></span>
                        <span class="bookmark-url">{{ row.bm.url }}</span>
                        <span class="bookmark-usage" :class="{ 'is-empty': !summaryOf(row.bm.id).total }">
                          {{ usageText(row.bm.id) }}
                        </span>
                      </div>
                    </div>
                    <div class="bookmark-category-path">{{ getCategoryPathForBookmark(row.bm.category_id) }}</div>
                    <div class="bookmark-actions">
                      <button class="bookmark-action-btn" @click="openBookmarkEdit(row.bm)">编辑</button>
                      <button class="bookmark-action-btn bookmark-action-delete" @click="deleteBookmarkItem(row.bm)">删除</button>
                    </div>
                  </div>
                </template>
                <div v-if="groupedBookmarks.length === 0" class="bookmark-empty">
                  <p>没有找到匹配的书签</p>
                </div>
                <div v-if="hasMoreBookmarkRows" ref="bookmarkSentinelRef" class="bookmark-load-more"></div>
              </div>
              <div v-if="selectedBookmarks.size > 0" class="bookmark-footer">
                <span class="bookmark-selected-count">已选择 {{ selectedBookmarks.size }} 个</span>
                <div class="bookmark-batch-actions">
                  <button class="btn-secondary-sm" @click="toggleSelectAll">全选/取消</button>
                  <button class="btn-danger-sm" @click="batchDeleteBookmarks">删除选中</button>
                  <select v-model="bookmarkMoveTarget" class="bookmark-move-select">
                    <option :value="null">移动到...</option>
                    <option v-for="cat in categoryFlatList" :key="cat.id" :value="cat.id">
                      {{ cat.displayName }}
                    </option>
                  </select>
                  <button class="btn-primary-sm" :disabled="!bookmarkMoveTarget" @click="batchMoveBookmarks">移动</button>
                </div>
              </div>

              <BaseDialog :show="showLinkHealthInstall" title="需要安装浏览器扩展" max-width="440px" @close="showLinkHealthInstall = false">
                <p class="link-health-install-text">
                  死链检测要在你的浏览器里读取目标网站的真实状态码，网页本身受跨域限制做不到。
                  安装本项目的浏览器扩展后即可使用，检测请求直接从你的浏览器发出，不经过云端。
                </p>
                <ol class="link-health-install-steps">
                  <li>Chrome/Edge：打开 <code>chrome://extensions</code> → 开发者模式 → 加载 <code>browser-extension/</code></li>
                  <li>Firefox：<code>about:debugging</code> → 临时载入 <code>manifest.firefox.json</code></li>
                  <li>Firefox 还需在扩展设置页点「授予访问所有网站权限」，否则检测一律为「待确认」</li>
                  <li>装好后刷新本页，入口会自动变成可用的统计行</li>
                </ol>
                <template #footer>
                  <button class="btn-primary-sm" @click="showLinkHealthInstall = false">知道了</button>
                </template>
              </BaseDialog>
            </div>

            <!-- Tags -->
            <div v-show="activeTab === 'tags'" class="tab-panel">
              <TagManagement />
            </div>

            <!-- Trend -->
            <div v-show="activeTab === 'trend'" class="tab-panel">
              <div class="panel-header">
                <h2 class="panel-title">趋势统计</h2>
                <p class="panel-desc">书签添加趋势与时间线</p>
              </div>

              <div class="trend-toolbar">
                <div class="trend-year-group" v-if="trendYears.length">
                  <button
                    class="trend-year-btn"
                    :class="{ active: !trendYearFilter }"
                    @click="trendYearFilter = null; scrollChartToEnd()"
                  >全部</button>
                  <button
                    v-for="year in trendYears"
                    :key="year"
                    class="trend-year-btn"
                    :class="{ active: trendYearFilter === year }"
                    @click="trendYearFilter = year; scrollChartToEnd()"
                  >{{ year }}年</button>
                </div>
                <div class="trend-granularity-group">
                  <button
                    class="trend-granularity-btn"
                    :class="{ active: trendGranularity === 'day' }"
                    @click="trendGranularity = 'day'"
                  >按天</button>
                  <button
                    class="trend-granularity-btn"
                    :class="{ active: trendGranularity === 'week' }"
                    @click="trendGranularity = 'week'"
                  >按周</button>
                  <button
                    class="trend-granularity-btn"
                    :class="{ active: trendGranularity === 'month' }"
                    @click="trendGranularity = 'month'"
                  >按月</button>
                </div>
              </div>

              <div class="trend-stats-row">
                <div class="trend-stat-block">
                  <span class="trend-stat-value accent">{{ trendTotal }}</span>
                  <span class="trend-stat-label">总书签</span>
                </div>
                <div class="trend-stat-block">
                  <span class="trend-stat-value">{{ trendAvg }}</span>
                  <span class="trend-stat-label">平均 / {{ trendGranularityLabel }}</span>
                </div>
                <div class="trend-stat-block">
                  <span class="trend-stat-value">{{ trendMax }}</span>
                  <span class="trend-stat-label">单{{ trendGranularityLabel }}最高</span>
                </div>
                <div class="trend-stat-block">
                  <span class="trend-stat-value">{{ trendPeriodCount }}</span>
                  <span class="trend-stat-label">{{ trendGranularityLabel === '日' ? '天数' : trendGranularityLabel === '周' ? '周数' : '月数' }}</span>
                </div>
              </div>

              <!-- SVG Chart -->
              <div class="trend-chart-wrap" ref="trendChartWrapRef">
                <svg v-if="chartBars.length > 0" :viewBox="`0 0 ${chartSvgWidth} 220`" class="trend-chart-svg" :style="chartSvgWidth > 700 ? { width: chartSvgWidth + 'px' } : { width: '100%' }" preserveAspectRatio="xMinYMin meet">
                  <!-- Y-axis grid lines & labels -->
                  <g v-for="yl in chartYLabels" :key="yl.value">
                    <line
                      :x1="marginLeft" :y1="yl.y" :x2="chartSvgWidth - marginRight" :y2="yl.y"
                      stroke="var(--border)" stroke-width="0.5"
                    />
                    <text
                      :x="marginLeft - 6" :y="yl.y + 4"
                      text-anchor="end" fill="var(--text-tertiary)" font-size="10"
                    >{{ yl.value }}</text>
                  </g>
                  <!-- X-axis line -->
                  <line
                    :x1="marginLeft" :y1="chartBottom" :x2="chartSvgWidth - marginRight" :y2="chartBottom"
                    stroke="var(--border)" stroke-width="1"
                  />
                  <!-- Bars -->
                  <g
                    v-for="(bar, i) in chartBars" :key="i"
                    class="trend-bar-group"
                    :class="{ active: trendFilter === bar.key }"
                    @click="handleBarClick(bar.key)"
                    style="cursor:pointer"
                  >
                    <rect
                      :x="bar.x" :y="bar.y" :width="bar.width" :height="bar.height"
                      :rx="2" :ry="2"
                      fill="var(--accent)"
                      class="trend-bar"
                    />
                    <text
                      v-if="bar.showLabel"
                      :x="bar.labelX" :y="chartBottom + 18"
                      text-anchor="end" fill="var(--text-tertiary)" font-size="9"
                      :transform="`rotate(-35, ${bar.labelX}, ${chartBottom + 18})`"
                    >{{ bar.label }}</text>
                    <text
                      :x="bar.x + bar.width / 2" :y="bar.y - 8"
                      text-anchor="middle" fill="var(--text)" font-size="10"
                      font-weight="600"
                    >{{ bar.count }}</text>
                  </g>
                </svg>
                <div v-else class="trend-chart-empty">
                  <p>暂无数据</p>
                </div>
              </div>

              <!-- Timeline -->
              <div class="trend-filter-bar" v-if="trendFilter">
                <span class="trend-filter-chip">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
                  </svg>
                  筛选：{{ trendFilterLabel }}
                  <span class="trend-filter-count">{{ trendFilterCount }} 个</span>
                </span>
                <button class="trend-filter-clear" @click="clearTrendFilter">清除筛选</button>
              </div>
              <div class="trend-timeline">
                <template v-for="row in renderedTrendRows" :key="row.key">
                  <div v-if="row.type === 'date'" class="timeline-date-header">
                    <span class="timeline-date">{{ row.date }}</span>
                    <span class="timeline-badge">{{ row.count }} 个</span>
                  </div>
                  <div
                    v-else
                    class="timeline-item"
                    @click="openBookmarkEdit(row.bm)"
                  >
                    <span class="timeline-time">{{ toLocalTimeStr(row.bm.created_at) }}</span>
                    <div class="timeline-icon">
                      <LazyIcon v-if="row.bm.url && getIconUrl(row.bm)" :size="20">
                        <img
                          :src="getIconUrl(row.bm)"
                          alt=""
                          @error="handleIconError(row.bm)"
                        />
                      </LazyIcon>
                      <div v-else class="timeline-letter-icon">{{ row.bm.name.charAt(0) }}</div>
                    </div>
                    <div class="timeline-info">
                      <div class="timeline-name">{{ row.bm.name }}</div>
                      <div class="timeline-meta">{{ getCategoryPathForBookmark(row.bm.category_id) }}</div>
                    </div>
                  </div>
                </template>
                <div v-if="hasMoreTrendRows" ref="trendSentinelRef" class="bookmark-load-more"></div>
              </div>
            </div>

            <Transition name="modal">
              <button v-if="trendShowBackTop" class="trend-back-top" @click="scrollTrendToTop" title="回到顶部">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="18 15 12 9 6 15"/>
                </svg>
              </button>
            </Transition>

            <!-- Clicks (本机使用统计) -->
            <div v-show="activeTab === 'clicks'" class="tab-panel">
              <div class="panel-header panel-header-row">
                <div class="panel-header-text">
                  <h2 class="panel-title">点击统计</h2>
                  <p class="panel-desc">本机记录，不上传云端；换设备或清除站点数据会丢失</p>
                </div>
                <div class="click-usage-inline">
                  <span class="click-usage-size">当前占用 {{ clickStatsSizeText }}</span>
                  <span class="click-usage-sep">·</span>
                  <button
                    type="button"
                    class="click-clear-btn"
                    v-tooltip="'清空后今日 / 本周 / 总计全部归零，无法恢复；不影响最近打开历史，书签本身不受影响'"
                    @click="clearClickStatsNow"
                  >
                    清空统计
                  </button>
                </div>
              </div>

              <div class="trend-stats-row">
                <div class="trend-stat-block">
                  <span class="trend-stat-value">{{ clickTotals.today }}</span>
                  <span class="trend-stat-label">今日点击</span>
                </div>
                <div class="trend-stat-block">
                  <span class="trend-stat-value">{{ clickTotals.week }}</span>
                  <span class="trend-stat-label">本周点击</span>
                </div>
                <div class="trend-stat-block">
                  <span class="trend-stat-value accent">{{ clickTotals.total }}</span>
                  <span class="trend-stat-label">总点击</span>
                </div>
                <div class="trend-stat-block">
                  <span class="trend-stat-value">
                    {{ clickTotals.tracked }}<span class="click-stat-sub">/{{ bookmarks.length }}</span>
                  </span>
                  <span class="trend-stat-label">用过的书签</span>
                </div>
              </div>

              <div class="click-section">
                <div class="click-section-head">
                  <h3>已记录的书签</h3>
                  <span>{{ clickListRows.length }} 个</span>
                  <div class="click-list-controls">
                    <input v-model="clickListQuery" type="text" class="click-search" placeholder="搜索书签…" />
                    <select v-model="clickListSort" class="click-sort" aria-label="排序方式">
                      <option value="total">总次数</option>
                      <option value="recent">最近打开</option>
                      <option value="today">今日次数</option>
                    </select>
                  </div>
                </div>
                <div v-if="clickListRows.length" class="click-list">
                  <div v-for="(item, i) in renderedClickRows" :key="item.id" class="click-item">
                    <div
                      class="click-row"
                      :class="{ expanded: expandedClickId === item.id }"
                      role="button"
                      tabindex="0"
                      @click="toggleClickTrend(item.id)"
                      @keydown.enter.prevent="toggleClickTrend(item.id)"
                      @keydown.space.prevent="toggleClickTrend(item.id)"
                    >
                      <span v-if="clickListSort === 'total'" class="click-rank">{{ i + 1 }}</span>
                      <span class="click-row-icon">
                        <LazyIcon v-if="item.bookmark.url && getIconUrl(item.bookmark)" :size="20">
                          <img :src="getIconUrl(item.bookmark)" alt="" @error="handleIconError(item.bookmark)" />
                        </LazyIcon>
                        <span v-else class="click-letter">{{ item.bookmark.name.charAt(0) }}</span>
                      </span>
                      <span class="click-row-name">{{ item.bookmark.name }}</span>
                      <span class="click-row-stats">
                        <span :class="{ zero: !item.today }">今 {{ item.today }}</span>
                        <span :class="{ zero: !item.week }">周 {{ item.week }}</span>
                        <span class="click-row-total">共 {{ item.total }}</span>
                      </span>
                      <span class="click-row-last">{{ formatExactOpenedAt(item.lastAt) }}</span>
                      <button class="click-row-open" v-tooltip="'打开书签'" @click.stop="openClickBookmark(item.bookmark)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="14" height="14">
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                          <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                        </svg>
                      </button>
                      <span class="click-row-chevron" :class="{ open: expandedClickId === item.id }">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12">
                          <polyline points="9 6 15 12 9 18"/>
                        </svg>
                      </span>
                    </div>

                    <div v-if="expandedClickId === item.id && expandedClickTrend" class="click-trend">
                      <div class="click-trend-summary">
                        <span v-if="expandedClickTrend.peak.count" class="click-trend-peak">
                          峰值 {{ expandedClickTrend.peak.key }} · {{ expandedClickTrend.peak.count }} 次
                        </span>
                        <span v-else class="click-trend-peak">最近 90 天没有点击</span>
                        <span>有记录 {{ expandedClickTrend.activeDays }} 天</span>
                        <span>最近 90 天共 {{ expandedClickTrend.total }} 次</span>
                        <span>自 {{ expandedClickTrend.since }} 起记录</span>
                      </div>
                      <svg class="click-trend-svg" :viewBox="`0 0 ${expandedClickTrend.points.length} 40`" preserveAspectRatio="none" role="img" :aria-label="`最近 90 天每天打开次数，峰值 ${expandedClickTrend.peak.count} 次`">
                        <rect
                          v-for="bar in trendBars"
                          :key="bar.key"
                          :x="bar.i"
                          :y="40 - bar.h"
                          :width="0.68"
                          :height="bar.h"
                          :class="{ peak: bar.peak, empty: bar.count === 0 }"
                        >
                          <title>{{ bar.key }} · {{ bar.count }} 次</title>
                        </rect>
                      </svg>
                      <div class="click-trend-axis">
                        <span>{{ expandedClickTrend.points[0].key }}</span>
                        <span>{{ expandedClickTrend.points[expandedClickTrend.points.length - 1].key }}</span>
                      </div>
                    </div>
                  </div>
                  <div v-if="hasMoreClickRows" ref="clickSentinelRef" class="bookmark-load-more"></div>
                </div>
                <p v-else class="click-empty">
                  {{ clickListQuery ? '没有匹配的书签' : '还没有点击记录：在主页打开任意书签卡片后开始累计。' }}
                </p>
              </div>
            </div>

            <!-- AI -->
            <div v-show="activeTab === 'ai'" class="tab-panel">
              <div class="panel-header">
                <h2 class="panel-title">AI 助手</h2>
                <p class="panel-desc">配置 AI 功能以获取智能书签建议</p>
              </div>
              <div class="ai-status-bar" :class="{ enabled: aiEnabled }">
                <span class="ai-status-dot"></span>
                <span class="ai-status-text">{{ aiEnabled ? 'AI 功能已启用' : 'AI 功能未配置' }}</span>
                <button v-if="isAuthenticated" type="button" class="ai-diag-btn" :disabled="diagDiagnosing" @click="runDiagnose">
                  <span v-if="diagDiagnosing">诊断中...</span>
                  <span v-else>诊断连接</span>
                </button>
              </div>

              <div v-if="diagResult" class="ai-diag-panel">
                <div class="ai-diag-head">
                  <span class="ai-diag-title">连接诊断报告</span>
                  <span class="ai-diag-time">{{ diagResult.checkedAt }}</span>
                  <button class="ai-diag-close" @click="diagResult = null">关闭</button>
                </div>
                <div class="ai-diag-summary" :class="diagAllOk ? 'diag-ok' : 'diag-fail'">
                  {{ diagResult.summary }}
                </div>
                <div class="ai-diag-note">
                  <span>端点 <code>{{ diagResult.config.baseUrl }}</code> ｜ 模型 <code>{{ diagResult.config.model }}</code> ｜ Key <code>{{ diagResult.config.apiKeyMasked }}</code>（{{ diagResult.config.apiKeyLength }} 位）</span>
                  <span>配置来源：Key={{ diagResult.config.source.apiKey }} BaseURL={{ diagResult.config.source.baseUrl }} 模型={{ diagResult.config.source.model }}</span>
                </div>
                <div class="ai-diag-table-wrap">
                  <table class="ai-diag-table">
                    <thead>
                      <tr>
                        <th>检查项</th>
                        <th>结论</th>
                        <th>耗时</th>
                        <th>状态</th>
                        <th>Retry-After</th>
                        <th>cf-ray</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in diagItems" :key="item.name">
                        <td class="ai-diag-name">{{ item.name }}</td>
                        <td :class="item.ok ? 'diag-ok-cell' : 'diag-fail-cell'">{{ item.verdict }}</td>
                        <td>{{ item.durationMs }}ms</td>
                        <td>{{ item.status || '-' }}</td>
                        <td>{{ item.retryAfter || '无' }}</td>
                        <td>{{ item.cfRay || '无' }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="ai-diag-detail">
                  <div v-for="item in diagItems" :key="`detail-${item.name}`" class="ai-diag-detail-item">
                    <div class="ai-diag-detail-name">{{ item.name }}</div>
                    <div v-if="item.networkError" class="ai-diag-error">网络错误：{{ item.networkError }}</div>
                    <div v-if="item.bodyPreview" class="ai-diag-body">{{ item.bodyPreview }}</div>
                  </div>
                </div>
              </div>

              <div v-if="isAuthenticated" class="ai-stack">
                <div class="setting-card full-width">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
                    </svg>
                    配置
                  </div>
                  <div class="config-fields">
                    <div>
                      <div class="input-label">API 密钥</div>
                      <div class="api-key-input-wrapper">
                        <input v-model="localApiKey" :type="showApiKey ? 'text' : 'password'" placeholder="sk-..." class="setting-input" />
                        <button class="btn-toggle-visibility" @click="showApiKey = !showApiKey">
                          <svg v-if="showApiKey" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                          </svg>
                          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                            <line x1="1" y1="1" x2="23" y2="23"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                    <div>
                      <div class="input-label">Base URL</div>
                      <input v-model="localBaseUrl" type="text" class="setting-input" />
                    </div>
                    <div>
                      <div class="input-label">模型</div>
                      <input v-model="localModel" type="text" class="setting-input" />
                    </div>
                    <button class="advanced-toggle" @click="showAdvanced = !showAdvanced">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                      高级配置
                    </button>
                    <div v-if="showAdvanced" class="advanced-fields">
                      <div>
                        <div class="input-label">Auth Header</div>
                        <input v-model="localAuthHeader" type="text" class="setting-input" />
                      </div>
                      <div>
                        <div class="input-label">Auth 前缀</div>
                        <input v-model="localAuthPrefix" type="text" class="setting-input" />
                      </div>
                    </div>
                    <button class="btn-primary-sm" style="padding:10px;text-align:center;" @click="saveAISettingsHandler" :disabled="aiSaving">
                      {{ aiSaving ? '保存中...' : '保存配置' }}
                    </button>
                  </div>
                </div>

                <div class="setting-card full-width prompt-card">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                    自定义 Prompt
                  </div>
                  <div class="check-row">
                    <span class="check-label">启用自定义提示词</span>
                    <label class="toggle-switch">
                      <input type="checkbox" v-model="localCustomPromptEnabled" />
                      <span class="toggle-slider"></span>
                    </label>
                  </div>
                  <textarea
                    v-if="localCustomPromptEnabled"
                    v-model="localCustomPrompt"
                      class="setting-input"
                      rows="6"
                      placeholder="输入自定义提示词... 可用变量：{name} {url}"
                  ></textarea>
                  <div v-if="localCustomPromptEnabled" style="margin-top:8px;">
                    <button class="btn-sm" @click="fillPromptTemplate">填充示例</button>
                    <button class="btn-primary-sm" style="margin-left:8px;" @click="savePromptSettings" :disabled="promptSaving">
                      {{ promptSaving ? '保存中...' : '保存 Prompt' }}
                    </button>
                  </div>
                </div>

                <div class="setting-card full-width">
                  <div class="card-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                    </svg>
                    功能
                  </div>
                  <div class="ai-features-list">
                    <div class="ai-feature-item">
                      <div class="ai-feature-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                      </div>
                      <div>
                        <div class="ai-feature-name">智能生成描述</div>
                        <div class="ai-feature-desc">自动生成书签描述</div>
                      </div>
                    </div>
                    <div class="ai-feature-item">
                      <div class="ai-feature-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                      </div>
                      <div>
                        <div class="ai-feature-name">分类推荐</div>
                        <div class="ai-feature-desc">智能分类建议</div>
                      </div>
                    </div>
                    <div class="ai-feature-item">
                      <div class="ai-feature-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                      </div>
                      <div>
                        <div class="ai-feature-name">批量生成</div>
                        <div class="ai-feature-desc">一次处理多个书签</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="!isAuthenticated" style="padding:24px;text-align:center;color:var(--text-secondary);font-size:0.875rem;">
                <p>登录后可以配置 AI 功能</p>
              </div>
            </div>

            <!-- About -->
            <div v-show="activeTab === 'about'" class="tab-panel">
              <div class="panel-header">
                <h2 class="panel-title">关于</h2>
                <p class="panel-desc">版本信息、技术栈和致谢</p>
              </div>
              <div class="settings-grid">
                <div class="setting-card full-width">
                  <div class="about-logo-area">
                    <div class="about-logo-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                      </svg>
                    </div>
                    <div class="about-title">{{ customTitle || '导航站' }}</div>
                    <div class="about-version">{{ versionInfo }}</div>
                  </div>
                  <div class="about-info-grid">
                    <div class="about-row">
                      <span class="label">框架</span>
                      <span class="value">Vue 3 + Vite</span>
                    </div>
                    <div class="about-row">
                      <span class="label">后端</span>
                      <span class="value">Cloudflare Pages + D1</span>
                    </div>
                    <div class="about-row">
                      <span class="label">运行环境</span>
                      <span class="value">Cloudflare Workers</span>
                    </div>
                    <div class="about-row">
                      <span class="label">许可</span>
                      <span class="value">Apache 2.0</span>
                    </div>
                  </div>
                  <a href="https://github.com/deerwan/nav" target="_blank" class="about-github-link">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                    GitHub
                  </a>
                  <div class="about-license">
                    基于 Apache License 2.0 开源
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </Transition>

    <!-- Bookmark Add/Edit Dialog -->
    <NavBookmarkEditModal
      :show="showBookmarkDialog"
      :category-options="categoryOptions"
      :all-tags="allTags"
      @close="closeBookmarkDialog"
      @save="handleSaveBookmark"
      ref="navBookmarkEditModalRef"
    />

    <ConfirmDialog ref="confirmDialog" />
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useSettings } from '@/composables/useSettings'
import { getIconUrl, handleIconError } from '@/composables/useIcon'
import { useIncrementalRender } from '@/composables/useIncrementalRender'
import { useTheme } from '@/composables/useTheme'
import { useAuth } from '@/composables/useAuth'
import { useBookmarks } from '@/composables/useBookmarks'
import { useAI } from '@/composables/useAI'
import { useSearchEngines } from '@/composables/useSearchEngines'
import { useToast } from '@/composables/useToast'
import { useAuthGuard } from '@/composables/useAuthGuard'
import { useLinkHealth } from '@/composables/useLinkHealth'
import { useClickStats } from '@/composables/useClickStats'
import { formatCheckedAt, linkStateMeta } from '@/utils/linkHealth'
import { formatExactOpenedAt, getDailySeries } from '@/utils/clickStats'
import { buildCategoryTree, getCategoryPath } from '@/utils/categoryTree'
import { searchBookmarks, SEARCH_FIELD_OPTIONS } from '@/utils/search'
import { findPublicBookmarksInPrivateCategories } from '@/utils/privacyCheck'
import { pickVisibleSelectedIds } from '@/utils/batchDeleteScope'
import MenuSettings from '@/components/settings/MenuSettings.vue'
import NavBookmarkEditModal from '@/components/NavBookmarkEditModal.vue'
import BaseDialog from '@/components/BaseDialog.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import TagManagement from '@/components/TagManagement.vue'
import LazyIcon from '@/components/LazyIcon.vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'action'])

const {
  themeMode, showSearch, hideEmptyCategories, publicMode,
  customTitle, avatarUrl, footerContent, randomWallpaper, wallpaperApi,
  displayMode, navCardBlur, navCardOpacity, navWallpaper, iconSources, proxyUrl,
  toggleSearch, toggleHideEmptyCategories, togglePublicMode,
  updateCustomTitle, updateFooterContent, toggleRandomWallpaper,
  updateWallpaperApi, updateAvatarUrl, toggleDisplayMode,
  updateNavWallpaper, setNavCardBlur, setNavCardOpacity,
  toggleIconSourceEnabled, toggleIconSourceLarger,
  moveIconSource, updateProxyUrl, parseIconSourceUrl,
  addIconSource, removeIconSource,
  navWallpaperHistory, wallpaperApiHistory
} = useSettings()

const { isDark, setThemeMode } = useTheme()
const { isAuthenticated, validateAuthState } = useAuth()
const { aiEnabled, aiSource, checkAIAvailability, saveAISettings, getAISettings, diagnoseConnection } = useAI()
const {
  SEARCH_ENGINES,
  enabledEngines,
  enabledSearchEnginesPanel,
  toggleEngine,
  toggleSearchEnginesPanel
} = useSearchEngines()

// Category editor (uses useBookmarks internally)
const { categories, bookmarks, fetchData, deleteBookmark, batchOperation, addBookmark, updateBookmark, allTags } = useBookmarks()

// 本机点击统计（localStorage）
const {
  summaryOf,
  totals: clickTotals,
  statsBytes: clickStatsBytes,
  clearStats: clearClickStats,
  state: clickStatsState
} = useClickStats()
const categoryFlatList = computed(() => buildCategoryTree(categories.value).flatList)

const { success: toastSuccess, error: toastError } = useToast()
const { requireAuth } = useAuthGuard()

const {
  hasExtension,
  checksEnabled,
  setEnabled,
  stateOf,
  checkedAtOf,
  lastError: linkHealthLastError,
  checkBookmarks: checkLinkHealth
} = useLinkHealth()

const showLinkHealthInstall = ref(false)
const linkHealthFilter = ref('all')
const linkHealthFilters = [
  { value: 'all', label: '全部' },
  { value: 'dead', label: '已失效' },
  { value: 'unsure', label: '待确认' }
]

const activeTab = ref('appearance')
const menuSettingsRef = ref(null)
const sidebarCollapsed = ref(localStorage.getItem('navSettingsSidebarCollapsed') === 'true')
watch(sidebarCollapsed, (val) => localStorage.setItem('navSettingsSidebarCollapsed', val))

const toggleSidebarCollapsed = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}
const avatarInput = ref(null)
const sliderActive = ref(false)
const showApiHistory = ref(false)
const showWallpaperHistory = ref(false)
const testDomain = ref('')
const isTesting = ref(false)
const testResults = ref([])
const showAddSource = ref(false)
const newSourceName = ref('')
const newSourceUrl = ref('')
const maxMenuItems = ref(7)

const showApiKey = ref(false)
const showAdvanced = ref(false)
const aiSaving = ref(false)
const localApiKey = ref('')
const localBaseUrl = ref('https://api.openai.com/v1')
const localModel = ref('gpt-4o-mini')
const localAuthHeader = ref('Authorization')
const localAuthPrefix = ref('Bearer ')
const localCustomPrompt = ref('')
const localCustomPromptEnabled = ref(false)
const promptSaving = ref(false)

const diagDiagnosing = ref(false)
const diagResult = ref(null)

const DIAG_ITEM_NAMES = {
  models: 'GET /models',
  completion: 'POST /chat/completions'
}

const diagItems = computed(() => {
  const checks = diagResult.value?.checks
  if (!checks) return []
  return Object.keys(DIAG_ITEM_NAMES).map(key => ({
    name: DIAG_ITEM_NAMES[key],
    ...checks[key]
  }))
})

const diagAllOk = computed(() => diagItems.value.every(item => item.ok))

const runDiagnose = async () => {
  diagDiagnosing.value = true
  diagResult.value = null
  try {
    const result = await diagnoseConnection()
    if (result.success) {
      diagResult.value = result
    } else {
      toastError(result.error || '诊断失败')
    }
  } catch (error) {
    console.error('[AI 诊断] 执行失败:', error)
    toastError('诊断执行失败，请查看浏览器控制台')
  } finally {
    diagDiagnosing.value = false
  }
}

// Bookmark tab state
const bookmarkSearch = ref('')
const clearBookmarkSearch = () => {
  bookmarkSearch.value = ''
}
const bookmarkCategoryFilter = ref(null)
const bookmarkSort = ref('default')
const bookmarkUnusedOnly = ref(false)
const selectedBookmarks = ref(new Set())
const bookmarkSearchField = ref('all')
const bookmarkSearchFieldOpen = ref(false)
const bmSearchFieldRef = ref(null)
const bmSearchFieldBtnRef = ref(null)
const bmSearchFieldDropdownRef = ref(null)
const bmDropdownStyle = ref({})

const openBmFieldDropdown = () => {
  bookmarkSearchFieldOpen.value = !bookmarkSearchFieldOpen.value
  if (!bookmarkSearchFieldOpen.value) return
  nextTick(() => {
    const rect = bmSearchFieldBtnRef.value?.getBoundingClientRect()
    if (rect) {
      bmDropdownStyle.value = {
        position: 'fixed',
        top: rect.bottom + 4 + 'px',
        right: document.documentElement.clientWidth - rect.right + 'px',
        zIndex: 99999
      }
    }
  })
}

const handleBmSearchClickAway = (e) => {
  if (bmSearchFieldRef.value && !bmSearchFieldRef.value.contains(e.target)) {
    if (bmSearchFieldDropdownRef.value && bmSearchFieldDropdownRef.value.contains(e.target)) return
    bookmarkSearchFieldOpen.value = false
  }
}

onMounted(() => document.addEventListener('click', handleBmSearchClickAway))
onUnmounted(() => document.removeEventListener('click', handleBmSearchClickAway))

const showBookmarkDialog = ref(false)
const confirmDialog = ref(null)
const navBookmarkEditModalRef = ref(null)
const bookmarkMoveTarget = ref(null)
const filterSelectOpen = ref(false)
const filterSelectRef = ref(null)
const filterCategoryInputRef = ref(null)
const filterCategoryQuery = ref('')
const filterCategoryFiltering = ref(false)

const selectedFilterCategoryName = computed(() => {
  if (bookmarkCategoryFilter.value === null) return ''
  const cat = categoryFlatList.value.find(c => c.id === bookmarkCategoryFilter.value)
  return cat?.name || ''
})

const filteredFilterCategories = computed(() => {
  if (!filterCategoryFiltering.value) return categoryFlatList.value
  const query = filterCategoryQuery.value.trim().toLowerCase()
  if (!query) return categoryFlatList.value
  return categoryFlatList.value.filter(cat => (cat.displayName || '').toLowerCase().includes(query))
})

const openFilterSelect = () => {
  filterSelectOpen.value = true
  filterCategoryFiltering.value = false
  filterCategoryQuery.value = selectedFilterCategoryName.value
  nextTick(() => filterCategoryInputRef.value?.select())
}

const handleFilterInput = () => {
  filterCategoryFiltering.value = true
  filterSelectOpen.value = true
}

const clearFilterInput = () => {
  filterCategoryQuery.value = ''
  filterCategoryFiltering.value = true
  bookmarkCategoryFilter.value = null
  filterSelectOpen.value = true
  nextTick(() => filterCategoryInputRef.value?.focus())
}

const closeFilterSelect = ({ resetEmpty = true } = {}) => {
  if (resetEmpty && filterCategoryFiltering.value && !filterCategoryQuery.value.trim()) {
    bookmarkCategoryFilter.value = null
  }
  filterSelectOpen.value = false
  filterCategoryFiltering.value = false
  filterCategoryQuery.value = selectedFilterCategoryName.value
}

const selectFilterCategory = (id) => {
  bookmarkCategoryFilter.value = id
  closeFilterSelect({ resetEmpty: false })
}

const commitFilterInput = (event) => {
  if (event?.isComposing) return
  const first = filteredFilterCategories.value[0]
  if (!filterCategoryQuery.value.trim()) {
    bookmarkCategoryFilter.value = null
  } else if (first) {
    bookmarkCategoryFilter.value = first.id
  }
  closeFilterSelect({ resetEmpty: false })
}

watch(bookmarkCategoryFilter, () => {
  if (!filterSelectOpen.value) filterCategoryQuery.value = selectedFilterCategoryName.value
})

const handleFilterClickAway = (e) => {
  if (filterSelectRef.value && !filterSelectRef.value.contains(e.target)) {
    closeFilterSelect()
  }
}

onMounted(() => {
  document.addEventListener('click', handleFilterClickAway)
})

onUnmounted(() => {
  document.removeEventListener('click', handleFilterClickAway)
})

const categoryOptions = computed(() => {
  if (!categories.value.length) return []
  const { flatList } = buildCategoryTree(categories.value)
  return flatList.map(cat => ({
    id: cat.id,
    displayName: cat.displayName
  }))
})

const tabs = [
  {
    id: 'appearance', name: '外观',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33"/><path d="M4.6 9a1.65 1.65 0 0 1-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 1 8.92 4.6"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>'
  },
  {
    id: 'data', name: '数据',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>'
  },
  {
    id: 'menu', name: '菜单',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>'
  },
  {
    id: 'bookmark', name: '书签',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>'
  },
  {
    id: 'tags', name: '标签',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>'
  },
  {
    id: 'trend', name: '趋势',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>'
  },
  {
    id: 'clicks', name: '点击',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 3l7 17 2.4-6.6L20 11 4 3z"/></svg>'
  },
  {
    id: 'ai', name: 'AI',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2a4 4 0 0 1 4 4c0 2-2 3-2 5h-4c0-2-2-3-2-5a4 4 0 0 1 4-4z"/><path d="M9 17h6v2a3 3 0 0 1-6 0v-2z"/><path d="M12 22v-3"/></svg>'
  },
  {
    id: 'about', name: '关于',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'
  }
]

const themeModes = [
  { value: 'light', label: '亮色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' }
]

const totalBookmarks = computed(() => bookmarks.value.length)
const privateBookmarks = computed(() => bookmarks.value.filter(b => b.is_private).length)
const privacyCheckItems = computed(() => findPublicBookmarksInPrivateCategories(bookmarks.value, categories.value))
const emptyCategoryCount = ref(0)

// 用「分类 id + 每个书签所属分类」生成数据指纹：数据没变就不重复请求
const buildDataSignature = () => {
  const catPart = categories.value.map(c => c.id).join(',')
  const bmPart = bookmarks.value.map(b => `${b.id}:${b.category_id}`).join(',')
  return `${catPart}|${bmPart}`
}

let lastEmptyCheckSignature = ''
let emptyCategoryCheckTimer = null

const checkEmptyCategoriesNow = async () => {
  if (!validateAuthState()) return
  lastEmptyCheckSignature = buildDataSignature()
  try {
    const response = await fetch('/api/cleanup-empty-categories', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}` }
    })
    if (response.status === 401) return
    const result = await response.json()
    if (result.success) {
      emptyCategoryCount.value = result.count || 0
    }
  } catch (error) {
    console.error('Failed to check empty categories:', error)
  }
}

// 分类/书签数据加载过程中会连续触发 deep watch，合并成一次请求
const checkEmptyCategories = () => {
  // 挂载时数据还没到，等 watch 触发的那次即可，避免首屏多发一次
  if (!categories.value.length) return
  if (buildDataSignature() === lastEmptyCheckSignature) return
  if (emptyCategoryCheckTimer) clearTimeout(emptyCategoryCheckTimer)
  emptyCategoryCheckTimer = setTimeout(() => {
    emptyCategoryCheckTimer = null
    checkEmptyCategoriesNow()
  }, 300)
}

watch([() => categories.value, () => bookmarks.value], () => {
  checkEmptyCategories()
}, { deep: true })

onMounted(() => {
  document.addEventListener('mouseup', handleSliderMouseUp)
  checkEmptyCategories()
})

onUnmounted(() => {
  document.removeEventListener('mouseup', handleSliderMouseUp)
  if (emptyCategoryCheckTimer) {
    clearTimeout(emptyCategoryCheckTimer)
    emptyCategoryCheckTimer = null
  }
})

defineExpose({
  // 清理空分类后需要立刻拿到新的数量，这里走立即检查而不是防抖版本
  refreshEmptyCategoryCount: checkEmptyCategoriesNow
})

const handleSliderMouseUp = () => {
  sliderActive.value = false
}

const versionInfo = computed(() => {
  const stored = localStorage.getItem('version')
  return stored || '1.0.0'
})

// Bookmark tab computed
// 收集选中分类及其所有后代分类的 ID（用于筛选书签）
const getCategoryWithDescendants = (categoryId) => {
  const ids = new Set()
  const visit = (id) => {
    if (ids.has(id)) return
    ids.add(id)
    categoryFlatList.value
      .filter(c => c.parent_id === id)
      .forEach(child => visit(child.id))
  }
  visit(categoryId)
  return ids
}

const filteredBookmarks = computed(() => {
  let result = bookmarks.value
  if (bookmarkCategoryFilter.value) {
    const ids = getCategoryWithDescendants(Number(bookmarkCategoryFilter.value))
    result = result.filter(b => ids.has(Number(b.category_id)))
  }
  if (bookmarkSearch.value) {
    result = searchBookmarks(result, bookmarkSearch.value, { field: bookmarkSearchField.value })
  }
  return result
})

// 统计以「书签集」为准，不是数缓存条目：缓存里可能残留已删除的书签，
// 而且只列失效/待确认两个数会丢掉分母，让人误以为「就这么多书签」。
const linkHealthSummary = computed(() => {
  const seen = new Set()
  const summary = { total: 0, checked: 0, ok: 0, unsure: 0, dead: 0, lastCheckedAt: 0 }
  for (const bm of bookmarks.value || []) {
    const url = typeof bm.url === 'string' ? bm.url.trim() : ''
    if (!url || seen.has(url)) continue
    seen.add(url)
    summary.total++

    const state = stateOf(url)
    if (state !== 'ok' && state !== 'unsure' && state !== 'dead') continue
    summary[state]++
    summary.checked++
    const at = checkedAtOf(url)
    if (at > summary.lastCheckedAt) summary.lastCheckedAt = at
  }
  return summary
})

const linkHealthFilteredBookmarks = computed(() => {
  if (linkHealthFilter.value === 'all') return filteredBookmarks.value
  return filteredBookmarks.value.filter(bm => stateOf(bm.url) === linkHealthFilter.value)
})

const recheckVisible = async () => {
  const result = await checkLinkHealth(linkHealthFilteredBookmarks.value, {
    force: true,
    onQueued: (count) => toastSuccess(`正在重新检测 ${count} 个链接`)
  })
  if (result.requested > 0) return
  if (result.reason === 'unavailable') toastError('死链检测不可用：请安装浏览器扩展并开启检测')
  else if (result.reason === 'busy') toastError('正在检测中，请稍后再试')
  else toastError('当前筛选结果里没有需要检测的链接')
}

const usageText = (bookmarkId) => {
  const s = summaryOf(bookmarkId)
  if (!s.total) return '未打开'
  return `今日 ${s.today} · 本周 ${s.week} · 共 ${s.total}`
}

// 点击页「最常用 / 最近打开」：把统计里的 id 映射回书签，已删除的条目自然被过滤掉
const mapClickItems = (items) => {
  const map = new Map(bookmarks.value.map(b => [Number(b.id), b]))
  return items.map(item => ({ ...item, bookmark: map.get(item.id) })).filter(item => item.bookmark)
}

const clickListSort = ref('total')
const clickListQuery = ref('')

// 所有有记录的书签（不再只给前 10），支持排序与搜索
const clickListRows = computed(() => {
  const q = clickListQuery.value.trim().toLowerCase()
  let items = mapClickItems(clickTotals.value.items)
  if (q) {
    items = items.filter(item => `${item.bookmark.name} ${item.bookmark.url}`.toLowerCase().includes(q))
  }
  const sorted = items.slice()
  const sort = clickListSort.value
  if (sort === 'recent') {
    sorted.sort((a, b) => b.lastAt - a.lastAt)
  } else if (sort === 'today') {
    sorted.sort((a, b) => b.today - a.today || b.total - a.total)
  } else {
    sorted.sort((a, b) => b.total - a.total || b.lastAt - a.lastAt)
  }
  return sorted
})

const openClickBookmark = (bookmark) => {
  if (bookmark && bookmark.url) window.open(bookmark.url, '_blank', 'noopener')
}

// 行内展开的按天走势（最近 90 天）
const expandedClickId = ref(null)
const expandedClickTrend = computed(() => {
  const id = expandedClickId.value
  if (id == null) return null
  const entry = clickStatsState.stats ? clickStatsState.stats[String(id)] : null
  return getDailySeries(entry, { days: 90, now: Date.now() })
})
const trendBars = computed(() => {
  const trend = expandedClickTrend.value
  if (!trend) return []
  const max = Math.max(1, trend.maxCount)
  return trend.points.map((point, i) => ({
    i,
    key: point.key,
    count: point.count,
    // 0 次不画柱子，避免出现一排 1px 的“噪音基线”
    h: point.count > 0 ? Math.max(2, Math.round((point.count / max) * 36)) : 0,
    peak: point.count > 0 && point.key === trend.peak.key
  }))
})
const toggleClickTrend = (id) => {
  expandedClickId.value = expandedClickId.value === id ? null : id
}

const clickStatsSizeText = computed(() => {
  const bytes = clickStatsBytes.value
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
})

const clearClickStatsNow = async () => {
  const confirmed = await confirmDialog.value.open(
    '确定清空所有点击统计吗？\n今日 / 本周 / 总计会全部归零，且无法恢复。不影响最近打开历史，书签本身不受影响。',
    '清空点击统计'
  )
  if (!confirmed) return
  clearClickStats()
  toastSuccess('点击统计已清空')
}

const groupedBookmarks = computed(() => {
  const groups = {}
  const onlyUnused = bookmarkUnusedOnly.value
  linkHealthFilteredBookmarks.value.forEach(bm => {
    if (onlyUnused && summaryOf(bm.id).total > 0) return
    const catId = bm.category_id || '__none__'
    if (!groups[catId]) {
      groups[catId] = { categoryId: bm.category_id, bookmarks: [] }
    }
    groups[catId].bookmarks.push(bm)
  })
  const sorted = Object.values(groups)
  sorted.sort((a, b) => {
    const idxA = categoryFlatList.value.findIndex(c => c.id === a.categoryId)
    const idxB = categoryFlatList.value.findIndex(c => c.id === b.categoryId)
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB)
  })
  // 排序只作用于分类组内部，保留分类吸顶 header 与分组结构
  if (bookmarkSort.value !== 'default') {
    for (const group of sorted) {
      group.bookmarks.sort((a, b) => {
        const sa = summaryOf(a.id)
        const sb = summaryOf(b.id)
        if (bookmarkSort.value === 'clicks') {
          if (sb.total !== sa.total) return sb.total - sa.total
          return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hans-CN')
        }
        return (sb.lastAt || 0) - (sa.lastAt || 0)
      })
    }
  }
  return sorted
})

// 当前列表实际渲染的书签（搜索 + 分类 + 死链 + 从未打开筛选之后）
const visibleBookmarks = computed(() => groupedBookmarks.value.flatMap(group => group.bookmarks))

// 批量删除/移动只认「当前可见且已选中」的书签：被筛选隐藏的已选项不能进入请求
const visibleSelectedBookmarkIds = computed(() =>
  pickVisibleSelectedIds(Array.from(selectedBookmarks.value), visibleBookmarks.value.map(bm => bm.id))
)

// 筛选/搜索变化后自动丢弃被隐藏的已选项，避免「已选择 N 个」里混入看不见的书签
watch(visibleBookmarks, (visible) => {
  if (selectedBookmarks.value.size === 0) return
  const visibleIds = new Set(visible.map(bm => bm.id))
  const next = new Set([...selectedBookmarks.value].filter(id => visibleIds.has(id)))
  if (next.size !== selectedBookmarks.value.size) selectedBookmarks.value = next
})

/* ===== Bookmark list incremental rendering ===== */
const bookmarkListRef = ref(null)

const bookmarkRows = computed(() => {
  const rows = []
  for (const group of groupedBookmarks.value) {
    rows.push({
      type: 'header',
      key: 'h-' + (group.categoryId || '__none__'),
      name: getCategoryName(group.categoryId),
      count: group.bookmarks.length
    })
    for (const bm of group.bookmarks) {
      rows.push({ type: 'bookmark', key: 'b-' + bm.id, bm })
    }
  }
  return rows
})

const {
  sentinelRef: bookmarkSentinelRef,
  rendered: renderedBookmarkRows,
  hasMore: hasMoreBookmarkRows
} = useIncrementalRender(bookmarkRows, {
  scrollRootRef: bookmarkListRef,
  activateWhen: () => activeTab.value === 'bookmark'
})

/* ===== Trend tab ===== */
const trendGranularity = ref('day')

const trendGranularityLabel = computed(() => {
  if (trendGranularity.value === 'week') return '周'
  if (trendGranularity.value === 'month') return '月'
  return '日'
})

function toLocalDateStr(utcStr) {
  if (!utcStr) return null
  const d = new Date(String(utcStr).replace(' ', 'T') + 'Z')
  if (isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function toLocalTimeStr(utcStr) {
  if (!utcStr) return ''
  const d = new Date(String(utcStr).replace(' ', 'T') + 'Z')
  if (isNaN(d.getTime())) return ''
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
}

function getTrendKey(createdAt) {
  if (!createdAt) return null
  const d = toLocalDateStr(createdAt)
  if (!d) return null
  if (trendGranularity.value === 'day') return d
  if (trendGranularity.value === 'month') return d.slice(0, 7) // YYYY-MM
  // week: Monday-based ISO week start
  const date = new Date(d + 'T00:00:00')
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(date.setDate(diff))
  return monday.toISOString().slice(0, 10)
}

function getWeekNumber(mondayStr) {
  const d = new Date(mondayStr + 'T00:00:00')
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNum = Math.ceil((((d - yearStart) / 86400000) + yearStart.getDay() + 1) / 7)
  return weekNum
}

function formatTrendLabel(key, showYear) {
  if (trendGranularity.value === 'month') return key // YYYY-MM
  if (trendGranularity.value === 'week') {
    const week = getWeekNumber(key)
    return showYear ? `${key.slice(0, 4)}-W${week}` : `W${week}`
  }
  if (showYear) return key // YYYY-MM-DD full
  return key.slice(5) // MM-DD
}

const trendYears = computed(() => {
  const years = new Set()
  bookmarks.value.forEach(bm => {
    const d = toLocalDateStr(bm.created_at)
    if (d) years.add(d.slice(0, 4))
  })
  return [...years].sort()
})

const trendYearFilter = ref(null)

const trendData = computed(() => {
  const counts = {}
  bookmarks.value.forEach(bm => {
    const key = getTrendKey(bm.created_at)
    if (!key) return
    if (trendYearFilter.value && !key.startsWith(trendYearFilter.value)) return
    counts[key] = (counts[key] || 0) + 1
  })
  const entries = Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]))
  const years = new Set(entries.map(([key]) => key.slice(0, 4)))
  const showYear = years.size > 1
  return entries.map(([key, count]) => ({ key, count, label: formatTrendLabel(key, showYear) }))
})

const trendTotal = computed(() => trendData.value.reduce((s, d) => s + d.count, 0))
const trendAvg = computed(() => trendData.value.length ? (trendTotal.value / trendData.value.length).toFixed(1) : '0')
const trendMax = computed(() => trendData.value.length ? Math.max(...trendData.value.map(d => d.count)) : 0)
const trendPeriodCount = computed(() => trendData.value.length)

const marginLeft = 40
const marginRight = 20
const marginTop = 20
const marginBottom = 40
const chartBottom = 220 - marginBottom

const chartSvgWidth = computed(() => {
  const n = trendData.value.length
  return Math.max(700, n * 28)
})

const trendYLMax = computed(() => {
  const max = trendMax.value
  if (max <= 0) return 1
  const step = Math.max(1, Math.ceil(max / 5))
  return step * 5
})

const chartYLabels = computed(() => {
  const steps = 5
  const labels = []
  const w = chartSvgWidth.value
  for (let i = 0; i <= steps; i++) {
    const val = Math.round((trendYLMax.value / steps) * i)
    labels.push({ value: val, y: marginTop + (chartBottom - marginTop) * (1 - i / steps) })
  }
  return labels
})

const chartBars = computed(() => {
  const data = trendData.value
  const n = data.length
  if (n === 0) return []
  const w = chartSvgWidth.value
  const chartW = w - marginLeft - marginRight
  const chartH = chartBottom - marginTop
  const step = chartW / n
  const barWidth = Math.min(28, Math.max(8, step * 0.6))
  const labelStep = Math.max(1, Math.ceil(n / 14))
  return data.map((d, i) => {
    const h = (d.count / trendYLMax.value) * chartH
    const x = marginLeft + i * step + (step - barWidth) / 2
    const y = chartBottom - h
    return {
      x, y, width: barWidth, height: h,
      count: d.count,
      key: d.key,
      label: d.label,
      showLabel: i % labelStep === 0 || i === n - 1,
      labelX: marginLeft + i * step + step / 2
    }
  })
})

const trendTimeline = computed(() => {
  const groups = {}
  bookmarks.value.forEach(bm => {
    const d = toLocalDateStr(bm.created_at) || '未知日期'
    if (trendYearFilter.value && !d.startsWith(trendYearFilter.value)) return
    if (!groups[d]) groups[d] = { date: d, bookmarks: [] }
    groups[d].bookmarks.push(bm)
  })
  return Object.values(groups)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(g => {
      g.bookmarks.sort((x, y) => {
        const tx = x.created_at ? new Date(String(x.created_at).replace(' ', 'T') + 'Z').getTime() : 0
        const ty = y.created_at ? new Date(String(y.created_at).replace(' ', 'T') + 'Z').getTime() : 0
        return ty - tx
      })
      return g
    })
})

const trendFilter = ref(null)

const trendFilterLabel = computed(() => {
  if (!trendFilter.value) return ''
  return trendFilter.value
})

const trendFilterCount = computed(() => {
  if (!trendFilter.value) return 0
  return bookmarks.value.filter(bm => {
    if (trendYearFilter.value) {
      const d = toLocalDateStr(bm.created_at)
      if (!d || !d.startsWith(trendYearFilter.value)) return false
    }
    return getTrendKey(bm.created_at) === trendFilter.value
  }).length
})

const settingsContentRef = ref(null)

const filteredTimeline = computed(() => {
  if (!trendFilter.value) return trendTimeline.value
  const groups = {}
  bookmarks.value.forEach(bm => {
    if (trendYearFilter.value) {
      const d = toLocalDateStr(bm.created_at)
      if (!d || !d.startsWith(trendYearFilter.value)) return
    }
    if (getTrendKey(bm.created_at) !== trendFilter.value) return
    const d = toLocalDateStr(bm.created_at) || '未知日期'
    if (!groups[d]) groups[d] = { date: d, bookmarks: [] }
    groups[d].bookmarks.push(bm)
  })
  return Object.values(groups)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(g => {
      g.bookmarks.sort((x, y) => {
        const tx = x.created_at ? new Date(String(x.created_at).replace(' ', 'T') + 'Z').getTime() : 0
        const ty = y.created_at ? new Date(String(y.created_at).replace(' ', 'T') + 'Z').getTime() : 0
        return ty - tx
      })
      return g
    })
})

const trendRows = computed(() => {
  const rows = []
  for (const group of filteredTimeline.value) {
    rows.push({ type: 'date', key: 'd-' + group.date, date: group.date, count: group.bookmarks.length })
    for (const bm of group.bookmarks) {
      rows.push({ type: 'item', key: 'i-' + bm.id, bm })
    }
  }
  return rows
})

const {
  sentinelRef: trendSentinelRef,
  rendered: renderedTrendRows,
  hasMore: hasMoreTrendRows
} = useIncrementalRender(trendRows, {
  scrollRootRef: settingsContentRef,
  activateWhen: () => activeTab.value === 'trend'
})

// 点击 tab 的「已记录的书签」：分批渲染，避免几百行一次挂满图标
const {
  sentinelRef: clickSentinelRef,
  rendered: renderedClickRows,
  hasMore: hasMoreClickRows
} = useIncrementalRender(clickListRows, {
  scrollRootRef: settingsContentRef,
  activateWhen: () => activeTab.value === 'clicks'
})

const handleBarClick = (key) => {
  if (trendFilter.value === key) {
    trendFilter.value = null
  } else {
    trendFilter.value = key
  }
}

const clearTrendFilter = () => {
  trendFilter.value = null
}

watch(trendGranularity, () => {
  trendFilter.value = null
  scrollChartToEnd()
})

watch(trendYearFilter, () => {
  trendFilter.value = null
})

watch(() => chartBars.value, () => {
  scrollChartToEnd()
}, { deep: false })

const trendChartWrapRef = ref(null)
const trendShowBackTop = ref(false)
let trendScrollHandler = null

const scrollTrendToTop = () => {
  settingsContentRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

const scrollChartToEnd = () => {
  nextTick(() => {
    const el = trendChartWrapRef.value
    if (el) el.scrollLeft = el.scrollWidth
  })
}

watch(activeTab, (tab) => {
  // 离开书签页签时清空选中，避免带着上一次的已选项进入批量删除
  if (tab !== 'bookmark') selectedBookmarks.value = new Set()
  if (tab === 'trend') {
    scrollChartToEnd()
    trendShowBackTop.value = false
    const el = settingsContentRef.value
    if (el) {
      trendScrollHandler = () => {
        trendShowBackTop.value = el.scrollTop > 80
      }
      el.addEventListener('scroll', trendScrollHandler, { passive: true })
    }
  } else {
    if (trendScrollHandler && settingsContentRef.value) {
      settingsContentRef.value.removeEventListener('scroll', trendScrollHandler)
      trendScrollHandler = null
    }
    trendShowBackTop.value = false
  }
})

function getCategoryPathForBookmark(categoryId) {
  if (!categoryId) return '无分类'
  const { map } = buildCategoryTree(categories.value)
  const path = getCategoryPath(categoryId, map)
  return path.map(c => c.name).join(' / ')
}

function getCategoryName(categoryId) {
  if (!categoryId) return '未分类'
  const cat = categoryFlatList.value.find(c => c.id === categoryId)
  return cat ? cat.displayName : '未分类'
}

const handleMigrateCategoryBookmarks = ({ id, name }) => {
  bookmarkCategoryFilter.value = id
  activeTab.value = 'bookmark'
  toastSuccess(`已切换到书签管理，可迁移或删除"${name}"分类及其子分类下的书签`)
}

// Bookmark handlers
const toggleBookmarkSelection = (id) => {
  if (selectedBookmarks.value.has(id)) {
    selectedBookmarks.value.delete(id)
  } else {
    selectedBookmarks.value.add(id)
  }
  selectedBookmarks.value = new Set(selectedBookmarks.value)
}
const toggleSelectAll = () => {
  // 只对当前可见行生效：搜索/分类/死链/从未打开筛选后的集合，
  // 避免「全选」把被筛选隐藏的书签也选中、随后被批量删除
  const visible = visibleBookmarks.value
  if (!visible.length) return
  const allSelected = visible.every(bm => selectedBookmarks.value.has(bm.id))
  const next = new Set(selectedBookmarks.value)
  visible.forEach(bm => {
    if (allSelected) next.delete(bm.id)
    else next.add(bm.id)
  })
  selectedBookmarks.value = next
}
const deleteBookmarkItem = async (bookmark) => {
  if (!requireAuth()) return
  const confirmed = await confirmDialog.value.open(
    `确定要删除书签"${bookmark.name}"吗？`,
    '删除书签'
  )
  if (!confirmed) return
  const result = await deleteBookmark(bookmark.id)
  if (result.success) {
    toastSuccess('已删除书签')
  } else {
    toastError(result.error || '删除失败')
  }
}
const batchDeleteBookmarks = async () => {
  if (!requireAuth()) return
  const ids = visibleSelectedBookmarkIds.value
  if (ids.length === 0) return
  if (!confirm(`确定要删除当前可见的 ${ids.length} 个书签吗？`)) return
  const result = await batchOperation('delete', ids)
  if (result.success) {
    toastSuccess(`已删除 ${ids.length} 个书签`)
    selectedBookmarks.value.clear()
    selectedBookmarks.value = new Set()
  } else {
    toastError('批量删除失败')
  }
}
const batchMoveBookmarks = async () => {
  if (!requireAuth()) return
  const ids = visibleSelectedBookmarkIds.value
  if (ids.length === 0 || !bookmarkMoveTarget.value) return
  const result = await batchOperation('move', ids, { categoryId: bookmarkMoveTarget.value })
  if (result.success) {
    toastSuccess(`已移动 ${ids.length} 个书签`)
    selectedBookmarks.value.clear()
    selectedBookmarks.value = new Set()
    bookmarkMoveTarget.value = null
  } else {
    toastError('批量移动失败')
  }
}
const openBookmarkAdd = () => {
  if (!requireAuth()) return
  if (navBookmarkEditModalRef.value) {
    navBookmarkEditModalRef.value.open(null)
  }
  showBookmarkDialog.value = true
}
const openBookmarkEdit = (bookmark) => {
  if (!requireAuth()) return
  if (navBookmarkEditModalRef.value) {
    navBookmarkEditModalRef.value.open(bookmark)
  }
  showBookmarkDialog.value = true
}
const closeBookmarkDialog = () => {
  showBookmarkDialog.value = false
}
const handleSaveBookmark = async (bookmark, formData) => {
  if (!formData.name.trim() || !formData.url.trim()) {
    toastError('名称和 URL 不能为空')
    return
  }
  let result
  if (bookmark) {
    result = await updateBookmark(bookmark.id, formData)
  } else {
    result = await addBookmark(formData)
  }
  if (result.success) {
    if (bookmark) {
      const categoryId = formData.category_id === '' || formData.category_id === null || formData.category_id === undefined
        ? null
        : Number(formData.category_id)
      const category = categoryId === null ? null : categories.value.find(c => c.id === categoryId)
      bookmarks.value = bookmarks.value.map(b => (
        b.id === bookmark.id
          ? {
              ...b,
              ...formData,
              category_id: categoryId,
              category_name: category ? category.name : null,
              is_private: formData.is_private ? 1 : 0
            }
          : b
      ))
    }
    toastSuccess(bookmark ? '已更新书签' : '已添加书签')
    closeBookmarkDialog()
  } else if (result.duplicate) {
    toastError(result.error || '该 URL 已存在')
  } else {
    toastError(result.error || '保存失败')
  }
}

const handleClose = async () => {
  /* 菜单 Tab 有未保存的分类修改时，先让用户处置，避免静默丢失。
     注意：菜单 Tab 用 v-show 保活，切到别的 Tab 后草稿仍在，所以这里不判断 activeTab。 */
  if (menuSettingsRef.value?.hasUnsaved?.()) {
    const canLeave = await menuSettingsRef.value.confirmLeave()
    if (!canLeave) return
  }
  emit('close')
}

const triggerAvatarUpload = () => {
  avatarInput.value?.click()
}

const handleAvatarChange = async (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async (event) => {
    await updateAvatarUrl(event.target.result)
  }
  reader.readAsDataURL(file)
}

const clearAvatar = async () => {
  await updateAvatarUrl('')
}

const handleRandomWallpaperToggle = () => {
  if (!randomWallpaper.value) {
    window.__savedWallpaper = navWallpaper.value
    updateNavWallpaper('')
  }
  toggleRandomWallpaper()
  if (!randomWallpaper.value && window.__savedWallpaper) {
    updateNavWallpaper(window.__savedWallpaper)
    window.__savedWallpaper = null
  }
}

const handleNavWallpaperChange = (value) => {
  if (randomWallpaper.value) return
  updateNavWallpaper(value)
}

const onApiHistoryBlur = () => {
  setTimeout(() => { showApiHistory.value = false }, 200)
}

const onWallpaperHistoryBlur = () => {
  setTimeout(() => { showWallpaperHistory.value = false }, 200)
}

const selectApiHistory = (item) => {
  updateWallpaperApi(item)
  showApiHistory.value = false
}

const selectWallpaperHistory = (item) => {
  updateNavWallpaper(item)
  showWallpaperHistory.value = false
}

const handleAddSource = () => {
  if (!newSourceUrl.value.trim()) return
  addIconSource({
    name: newSourceName.value.trim() || newSourceUrl.value.trim(),
    url: newSourceUrl.value.trim()
  })
  newSourceName.value = ''
  newSourceUrl.value = ''
  showAddSource.value = false
}

const handleClearAllIcons = async () => {
  if (!requireAuth()) return
  const confirmed = await confirmDialog.value.open(
    '确定要清除全部书签的自定义图标吗？\n清除后，对应页面显示时将自动从图标源重新获取。',
    '清除全部书签图标'
  )
  if (!confirmed) return
  const result = await batchOperation('clear-icons')
  if (result.success) {
    toastSuccess('已清除全部书签图标')
  } else {
    toastError(result.error || '清除失败')
  }
}

// 选择优先展示的图标（直连优先，直连失败时用代理）
const getPreferredIcon = (result) => {
  if (result.direct.success && result.direct.testedUrl) {
    return { url: result.direct.testedUrl, width: result.direct.width, height: result.direct.height, tag: '直连' }
  }
  if (result.proxy.success && result.proxy.testedUrl) {
    return { url: result.proxy.testedUrl, width: result.proxy.width, height: result.proxy.height, tag: '代理' }
  }
  return null
}

const handleTestAll = async () => {
  if (!testDomain.value.trim()) return
  isTesting.value = true
  testResults.value = iconSources.value.map(source => ({
    id: source.id,
    name: source.name,
    url: source.url,
    enabled: source.enabled,
    direct: { loading: true, success: false, error: null, size: null, duration: null, testedUrl: null, width: null, height: null },
    proxy: { loading: false, success: false, error: null, size: null, duration: null, testedUrl: null, width: null, height: null }
  }))

  try {
    await Promise.all(testResults.value.map(async (result) => {
      const source = iconSources.value.find(s => s.id === result.id)
      const useLarger = source?.useLarger || false
      let iconUrl = result.url.replace('{domain}', testDomain.value).replace('{origin}', `https://${testDomain.value}`).replace('{url}', encodeURIComponent(`https://${testDomain.value}`))
      if (useLarger) iconUrl += iconUrl.includes('?') ? '&larger=true' : '?larger=true'
      result.direct.testedUrl = iconUrl
      if (!result.enabled) {
        result.direct.loading = false
        result.direct.success = false
        result.direct.error = '未启用'
      } else {
        const startTime = Date.now()
        try {
          const img = new Image()
          await new Promise((resolve, reject) => {
            img.onload = resolve
            img.onerror = () => reject(new Error('加载失败'))
            img.src = iconUrl
          })
          result.direct.success = true
          result.direct.size = `${img.width}x${img.height}`
          result.direct.width = img.width
          result.direct.height = img.height
          result.direct.duration = Date.now() - startTime
        } catch (err) {
          result.direct.success = false
          result.direct.error = err.message || '请求失败'
          result.direct.duration = Date.now() - startTime
        }
        result.direct.loading = false
      }
      if (proxyUrl.value) {
        result.proxy.loading = true
        const proxyIconUrl = proxyUrl.value + encodeURIComponent(iconUrl)
        result.proxy.testedUrl = proxyIconUrl
        const startTime2 = Date.now()
        try {
          const img2 = new Image()
          await new Promise((resolve, reject) => {
            img2.onload = resolve
            img2.onerror = () => reject(new Error('加载失败'))
            img2.src = proxyIconUrl
          })
          result.proxy.success = true
          result.proxy.size = `${img2.width}x${img2.height}`
          result.proxy.width = img2.width
          result.proxy.height = img2.height
          result.proxy.duration = Date.now() - startTime2
        } catch (err) {
          result.proxy.success = false
          result.proxy.error = err.message || '请求失败'
          result.proxy.duration = Date.now() - startTime2
        }
        result.proxy.loading = false
      }
    }))
  } finally {
    isTesting.value = false
  }
}

const loadAISettings = async () => {
  if (!isAuthenticated.value) return
  const result = await getAISettings()
  if (result.success) {
    localApiKey.value = result.apiKey || ''
    localBaseUrl.value = result.baseUrl || 'https://api.openai.com/v1'
    localModel.value = result.model || 'gpt-4o-mini'
    localAuthHeader.value = result.authHeader || 'Authorization'
    localAuthPrefix.value = result.authPrefix !== undefined ? result.authPrefix : 'Bearer '
  }
}

const saveAISettingsHandler = async () => {
  aiSaving.value = true
  try {
    const settingsToSave = {
      baseUrl: localBaseUrl.value,
      model: localModel.value,
      authHeader: localAuthHeader.value,
      authPrefix: localAuthPrefix.value
    }
    if (localApiKey.value) settingsToSave.apiKey = localApiKey.value
    const result = await saveAISettings(settingsToSave)
    if (result.success) {
      toastSuccess('AI 配置已保存')
      localApiKey.value = ''
      await loadAISettings()
      await checkAIAvailability()
    } else {
      toastError(result.error || '保存失败')
    }
  } catch (error) {
    toastError('保存失败')
  } finally {
    aiSaving.value = false
  }
}

const loadPrompts = async () => {
  if (!isAuthenticated.value) return
  const result = await getAISettings()
  if (result.success) {
    localCustomPrompt.value = result.customPromptDescription || ''
    localCustomPromptEnabled.value = result.customPromptDescriptionEnabled || false
  }
}

const savePromptSettings = async () => {
  promptSaving.value = true
  try {
    const result = await saveAISettings({
      customPromptDescription: localCustomPrompt.value,
      customPromptDescriptionEnabled: localCustomPromptEnabled.value
    })
    if (result.success) {
      toastSuccess('Prompt 配置已保存')
    } else {
      toastError(result.error || '保存失败')
    }
  } catch (error) {
    toastError('保存失败')
  } finally {
    promptSaving.value = false
  }
}

const fillPromptTemplate = () => {
  localCustomPrompt.value = `为以下书签生成简洁的中文描述：

名称：{name}
链接：{url}

要求：
1. 使用简体中文
2. 一句话说明网站功能或内容，20字以内
3. 直接返回描述文本，不要引号或其他格式

示例：
- GitHub → 全球最大的代码托管和协作平台
- 知乎 → 中文互联网高质量问答社区
- MDN Web Docs → Web 技术权威文档和学习资源`
  toastSuccess('已填充示例模板')
}

watch(() => props.show, async (newVal) => {
  if (newVal) {
    activeTab.value = 'appearance'
    document.body.style.overflow = 'hidden'
    if (isAuthenticated.value) {
      await checkAIAvailability()
      await loadAISettings()
      await loadPrompts()
    }
    await fetchData({ forceRefresh: true })
  } else {
    document.body.style.overflow = ''
    // 关闭设置弹窗时清空选中，避免下次打开时残留上一次的已选项
    selectedBookmarks.value = new Set()
  }
})
</script>

<style scoped>
/* ===== CSS Variables ===== */
.nav-settings-overlay {
  --ov-bg: color-mix(in srgb, var(--bg) 88%, transparent);
  --ov-border: var(--border);
  --ov-glow-1: color-mix(in srgb, var(--success) 6%, transparent);
  --ov-glow-2: color-mix(in srgb, var(--info) 4%, transparent);
  --ov-shadow: 0 0 0 1px color-mix(in srgb, var(--shadow) 35%, transparent), 0 40px 120px -20px var(--shadow-xl);

  --sidebar-border: var(--border);
  --text-primary: var(--text);
  --text-secondary: var(--text-secondary);
  --text-muted: var(--text-tertiary);
  --nav-text: var(--text-secondary);
  --nav-text-hover: var(--text);
  --nav-bg-hover: var(--bg-hover);
  --nav-active-bg: color-mix(in srgb, var(--success) 10%, transparent);
  --nav-active-text: var(--success);
  --nav-indicator: var(--success);

  --card-bg: color-mix(in srgb, var(--bg) 78%, transparent);
  --card-border: var(--border);
  --card-border-hover: var(--border-light);
  --card-shadow-hover: 0 8px 32px -12px var(--shadow-md);
  --card-hover-bg: color-mix(in srgb, var(--bg-secondary) 92%, transparent);

  --toggle-bg: var(--bg-tertiary);
  --toggle-dot: var(--text-tertiary);
  --toggle-active-bg: color-mix(in srgb, var(--success) 28%, transparent);
  --toggle-active-dot: var(--success);

  --input-bg: var(--bg-secondary);
  --input-border: var(--border);
  --input-text: var(--text);
  --input-placeholder: var(--text-tertiary);

  --accent: var(--success);
  --accent-bg: color-mix(in srgb, var(--success) 12%, transparent);
  --accent-border: color-mix(in srgb, var(--success) 22%, transparent);

  --slider-track: var(--bg-tertiary);
  --slider-thumb: var(--success);

  --row-divider: var(--border-light);
  --scrollbar-thumb: var(--border);
}

.nav-settings-overlay {
  position: fixed;
  inset: 5%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  border-radius: var(--radius-lg, 16px);
  overflow: hidden;
}

.nav-settings-overlay.slider-active {
  opacity: 0.15 !important;
}

.nav-settings-modal {
  width: 100%;
  height: 100%;
  background: var(--ov-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: 28px;
  border: 1px solid var(--ov-border);
  box-shadow: var(--ov-shadow);
  display: flex;
  overflow: hidden;
  position: relative;
}

.nav-settings-modal::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 28px;
  background: linear-gradient(145deg, var(--ov-glow-1) 0%, var(--ov-glow-2) 30%, transparent 60%);
  pointer-events: none;
  z-index: 0;
}

/* ===== Sidebar ===== */
.settings-sidebar {
  width: 150px;
  flex-shrink: 0;
  padding: 28px 16px;
  border-right: 1px solid var(--sidebar-border);
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 1;
  transition: width 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.sidebar-header {
  padding: 0 12px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--sidebar-border);
}

.sidebar-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.collapse-btn {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid var(--card-border);
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  flex-shrink: 0;
}

.collapse-btn:hover {
  background: var(--nav-bg-hover);
  border-color: var(--card-border);
  color: var(--text-primary);
}

.collapse-btn svg { width: 14px; height: 14px; }

.modal-close-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 10;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--nav-bg-hover);
  border: 1px solid var(--card-border);
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-close-btn:hover {
  background: color-mix(in srgb, var(--error) 14%, transparent);
  border-color: color-mix(in srgb, var(--error) 22%, transparent);
  color: var(--error);
}

.modal-close-btn svg { width: 14px; height: 14px; }

.sidebar-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 16px;
}

.nav-tab-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: transparent;
  border: none;
  border-radius: 10px;
  color: var(--nav-text);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  text-align: left;
  width: 100%;
  position: relative;
  font-family: inherit;
}

.nav-tab-btn svg {
  width: 16px; height: 16px;
  flex-shrink: 0;
  opacity: 0.6;
  transition: opacity 0.2s;
}

.nav-tab-btn:hover {
  color: var(--nav-text-hover);
  background: var(--nav-bg-hover);
}

.nav-tab-btn.active {
  color: var(--nav-active-text);
  background: var(--nav-active-bg);
}

.nav-tab-btn.active::before {
  content: '';
  position: absolute;
  left: -16px;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background: var(--nav-indicator);
  border-radius: 0 3px 3px 0;
}

.nav-tab-btn.active svg { opacity: 1; }

/* ===== Content ===== */
.settings-content {
  flex: 1;
  padding: 28px 20px;
  overflow-y: auto;
  position: relative;
  z-index: 1;
}

.settings-content.content-flush {
  padding: 0;
  overflow: hidden;
}

.settings-content::-webkit-scrollbar { width: 4px; }
.settings-content::-webkit-scrollbar-track { background: transparent; }
.settings-content::-webkit-scrollbar-thumb { background: var(--scrollbar-thumb); border-radius: 2px; }

.tab-panel { animation: fadeSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1); }

@keyframes fadeSlideIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 标题与副标题同行（基线对齐），副标题字号小于标题。
   这样标题区只占一行，不再在标题下方白留一行高度。
   行高必须收紧：默认继承 body 的 1.6，18.4px 标题会撑出 29.4px 行盒，
   文字上下各多出 5px 空白，与 margin-bottom 叠起来就是一条明显的空带。 */
.panel-header {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-bottom: 16px;
}
.panel-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.02em;
  line-height: 1.3;
}
.panel-desc {
  font-size: 0.8rem;
  color: var(--text-secondary);
  font-weight: 400;
  line-height: 1.4;
}

/* 右侧挂操作区的标题行：左「标题 + 副标题」，右按钮组 */
.panel-header-row {
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  /* 让出设置弹窗右上角的关闭按钮（16px 边距 + 30px 宽 + 间隔），否则右侧那组会被 X 压住 */
  padding-right: 40px;
}
.panel-header-row .panel-header-text {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
  min-width: 0;
}
.click-usage-inline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding-top: 2px;
}
.click-usage-size,
.click-usage-sep {
  font-size: 0.7rem;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.click-clear-btn {
  padding: 4px 8px;
  border-radius: 7px;
  border: 1px solid color-mix(in srgb, var(--error, #dc2626) 35%, transparent);
  background: transparent;
  color: var(--error, #dc2626);
  font-size: 0.75rem;
  line-height: 1.2;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.click-clear-btn:hover {
  background: color-mix(in srgb, var(--error, #dc2626) 10%, transparent);
  border-color: color-mix(in srgb, var(--error, #dc2626) 55%, transparent);
}

/* ===== Grid ===== */
.settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.settings-grid .full-width { grid-column: 1 / -1; }

.setting-card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 16px;
  padding: 20px;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.setting-card:hover {
  background: var(--card-hover-bg);
  border-color: var(--card-border-hover);
  box-shadow: var(--card-shadow-hover);
}

.card-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.card-label svg { width: 14px; height: 14px; opacity: 0.5; }

/* ===== Toggle ===== */
.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
}
.toggle-row + .toggle-row { border-top: 1px solid var(--row-divider); }
.toggle-info { flex: 1; }
.toggle-name { font-size: 0.8125rem; font-weight: 500; color: var(--text-primary); }
.toggle-desc { font-size: 0.7rem; color: var(--text-secondary); margin-top: 1px; }

/* ===== Search engines ===== */
.engine-check-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--row-divider);
}

.engine-check-item {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  padding: 5px 6px;
  border-radius: 8px;
  font-size: 0.78rem;
  color: var(--text-primary);
  cursor: pointer;
  transition: background 0.15s ease;
}

.engine-check-item:hover {
  background: var(--card-hover-bg);
}

.engine-check-item input {
  margin: 0;
  accent-color: var(--nav-primary);
  flex-shrink: 0;
}

.engine-check-icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border-radius: 3px;
}

.engine-check-item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
  flex-shrink: 0;
}
.toggle-switch input { opacity: 0; width: 0; height: 0; }

.toggle-slider {
  position: absolute;
  inset: 0;
  background: var(--toggle-bg);
  border-radius: 11px;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  cursor: pointer;
}

.toggle-slider::before {
  content: '';
  position: absolute;
  width: 16px; height: 16px;
  left: 3px; bottom: 3px;
  background: var(--toggle-dot);
  border-radius: 50%;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.toggle-switch input:checked + .toggle-slider {
  background: var(--toggle-active-bg);
}
.toggle-switch input:checked + .toggle-slider::before {
  transform: translateX(18px);
  background: var(--toggle-active-dot);
}

/* ===== Theme Selector ===== */
.theme-selector { display: flex; gap: 6px; }

.theme-btn {
  flex: 1;
  padding: 8px 10px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 10px;
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  text-align: center;
  font-family: inherit;
}

.theme-btn:hover { background: var(--nav-bg-hover); color: var(--nav-text-hover); }
.theme-btn.active {
  background: var(--accent-bg);
  border-color: var(--accent-border);
  color: var(--accent);
}

/* ===== Input ===== */
.setting-input {
  width: 100%;
  padding: 10px 12px;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  color: var(--input-text);
  font-size: 0.8125rem;
  font-family: inherit;
  outline: none;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.setting-input:focus {
  border-color: var(--accent-border);
  background: var(--card-hover-bg);
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.06);
}

.setting-input::placeholder { color: var(--input-placeholder); }

.setting-input[disabled] {
  opacity: 0.4;
  cursor: not-allowed;
}

textarea.setting-input {
  min-height: 80px;
  resize: vertical;
  font-family: 'SF Mono', Monaco, 'Cascadia Code', monospace;
  font-size: 0.75rem;
  line-height: 1.6;
}

.input-with-btn { display: flex; gap: 8px; }
.input-with-btn .setting-input { flex: 1; }

.input-label {
  font-size: 0.7rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.btn-sm {
  padding: 8px 14px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 10px;
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  font-family: inherit;
}
.btn-sm:hover { background: var(--nav-bg-hover); color: var(--nav-text-hover); }

.btn-primary-sm {
  padding: 8px 14px;
  background: var(--accent-bg);
  border: 1px solid var(--accent-border);
  border-radius: 10px;
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  font-family: inherit;
  white-space: nowrap;
}
.btn-primary-sm:hover { background: rgba(16, 185, 129, 0.18); }
.btn-primary-sm:disabled { opacity: 0.5; cursor: not-allowed; }

/* ===== Slider ===== */
.slider-row { display: flex; align-items: center; gap: 12px; }

.slider-row input[type="range"] {
  flex: 1;
  -webkit-appearance: none;
  appearance: none;
  height: 4px;
  background: var(--slider-track);
  border-radius: 2px;
  outline: none;
}

.slider-row input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px; height: 16px;
  background: var(--slider-thumb);
  border-radius: 50%;
  cursor: pointer;
  border: 2px solid var(--accent-border);
  transition: all 0.15s;
}

.slider-row input[type="range"]::-webkit-slider-thumb:hover {
  transform: scale(1.2);
  box-shadow: 0 0 20px rgba(16, 185, 129, 0.2);
}

.slider-value {
  min-width: 42px;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--accent);
  font-family: 'SF Mono', Monaco, monospace;
  text-align: right;
}

.slider-label { font-size: 0.75rem; color: var(--text-secondary); }

/* ===== Collapsed Sidebar ===== */
.settings-sidebar.collapsed {
  width: 52px;
  min-width: 52px;
  padding: 28px 8px;
}

.settings-sidebar.collapsed .sidebar-title {
  display: none;
}

.settings-sidebar.collapsed .nav-tab-btn {
  justify-content: center;
  padding: 10px 0;
  gap: 0;
}

.settings-sidebar.collapsed .nav-tab-btn span {
  display: none;
}

.settings-sidebar.collapsed .nav-tab-btn.active::before {
  left: -8px;
}

.settings-sidebar.collapsed .collapse-btn {
  border: none;
  background: transparent;
}

.settings-sidebar.collapsed .collapse-btn:hover {
  background: var(--nav-bg-hover);
}

/* ===== Test Table ===== */
.test-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.7rem;
}

.test-table th {
  text-align: left;
  padding: 8px 10px;
  color: var(--text-secondary);
  border-bottom: 1px solid var(--row-divider);
  font-weight: 500;
  white-space: nowrap;
}

.test-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--row-divider);
  color: var(--text-primary);
}

.test-table tr:last-child td { border-bottom: none; }

.source-name { font-weight: 500; }

/* ===== Icon Source List ===== */
.icon-sources-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
}

.icon-source-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 10px;
}

.source-controls {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.move-btn {
  width: 18px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 0.7rem;
  cursor: pointer;
  border-radius: 4px;
  padding: 0;
}

.move-btn:hover:not(:disabled) {
  background: var(--nav-bg-hover);
  color: var(--text-primary);
}

.move-btn:disabled { opacity: 0.3; cursor: default; }

.source-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.source-info .source-name {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.source-info .source-url {
  font-size: 0.65rem;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.larger-checkbox {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.65rem;
  color: var(--text-muted);
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}

.larger-checkbox input { cursor: pointer; }

.delete-btn {
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 1rem;
  cursor: pointer;
  border-radius: 6px;
  flex-shrink: 0;
  padding: 0;
}

.delete-btn:hover { color: var(--error); background: var(--nav-bg-hover); }

.add-source-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
  padding: 12px;
  background: var(--nav-bg);
  border: 1px dashed var(--card-border);
  border-radius: 10px;
}

.add-source-hint {
  font-size: 0.65rem;
  color: var(--text-muted);
}

.add-source-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.text-btn {
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.75rem;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 8px;
}

.text-btn:hover { color: var(--text-primary); background: var(--nav-bg-hover); }

.add-source-btn {
  border: none;
  background: transparent;
  color: var(--accent);
  font-size: 0.75rem;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 8px;
  margin-bottom: 2px;
}

.add-source-btn:hover { background: var(--nav-bg-hover); }

.batch-clear-icon-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid var(--card-border);
  background: var(--card-bg);
  color: var(--text-secondary);
  font-size: 0.75rem;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 10px;
  margin-top: 4px;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.batch-clear-icon-btn:hover {
  border-color: var(--error);
  color: var(--error);
  background: color-mix(in srgb, var(--error) 8%, transparent);
}
.status-ok { color: var(--accent); }
.status-fail { color: var(--error); }
.status-loading { color: var(--accent); opacity: 0.7; }
.status-disabled { color: var(--text-muted); }
.url-cell {
  font-size: 0.65rem;
  color: var(--text-muted);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ===== Test Icon Preview ===== */
.test-icon-cell {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.test-icon-preview {
  max-width: 48px;
  max-height: 48px;
  object-fit: contain;
  vertical-align: middle;
}
.test-icon-tag {
  font-size: 0.6rem;
  color: var(--text-muted);
  white-space: nowrap;
}

/* ===== AI Stack ===== */
.ai-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.config-fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.advanced-fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-left: 8px;
}

/* ===== Stats ===== */
.stats-bento { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 16px; }

.stat-block {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 14px;
  padding: 18px;
  text-align: center;
}

.stat-number {
  font-size: 2rem;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.03em;
  line-height: 1;
  font-family: 'SF Mono', Monaco, monospace;
}

.stat-number .accent { color: var(--accent); }

.stat-label {
  font-size: 0.7rem;
  color: var(--text-secondary);
  margin-top: 6px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 500;
}

/* ===== Action Row ===== */
.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  cursor: pointer;
  transition: all 0.2s;
}
.action-row + .action-row { border-top: 1px solid var(--row-divider); }
.action-row:hover .action-arrow { transform: translateX(4px); }

.action-info .action-name { font-size: 0.8125rem; font-weight: 500; color: var(--text-primary); }
.action-info .action-desc { font-size: 0.7rem; color: var(--text-secondary); margin-top: 1px; }

.action-arrow { color: var(--text-muted); transition: all 0.2s; }
.action-arrow svg { width: 16px; height: 16px; }

/* ===== Privacy Check ===== */
.privacy-check-summary { font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 6px; }
.privacy-check-summary strong { color: var(--warning); font-weight: 600; }
.privacy-check-empty { font-size: 0.8125rem; color: var(--text-secondary); }
.privacy-check-list { display: flex; flex-direction: column; max-height: 240px; overflow-y: auto; }
.privacy-check-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  background: none;
  border: none;
  border-top: 1px solid var(--row-divider);
  text-align: left;
  cursor: pointer;
  font: inherit;
}
.privacy-check-item:first-child { border-top: none; }
.privacy-check-name {
  font-size: 0.8125rem;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s;
}
.privacy-check-item:hover .privacy-check-name { color: var(--accent); text-decoration: underline; }
.privacy-check-cat {
  font-size: 0.7rem;
  color: var(--text-secondary);
  flex-shrink: 0;
  max-width: 45%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ===== Sortable ===== */
.sortable-list { display: flex; flex-direction: column; gap: 6px; }

.sortable-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 12px;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  cursor: default;
}

.sortable-item:hover {
  background: var(--card-hover-bg);
  border-color: var(--card-border-hover);
}

.sortable-item.dragging { opacity: 0.4; }

.sort-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--text-muted);
  cursor: grab;
  flex-shrink: 0;
  transition: color 0.2s;
}
.sort-handle:hover { color: var(--text-secondary); }
.sort-handle:active { cursor: grabbing; }
.sort-handle svg { width: 16px; height: 16px; }

.sort-order-num {
  font-size: 0.65rem;
  font-weight: 600;
  color: var(--text-muted);
  font-family: 'SF Mono', Monaco, monospace;
  min-width: 18px;
  text-align: center;
}

.sort-item-info { flex: 1; min-width: 0; }
.sort-item-name { font-size: 0.8125rem; font-weight: 600; color: var(--text-primary); }
.sort-item-meta { font-size: 0.7rem; color: var(--text-secondary); margin-top: 1px; }

.sort-badge {
  font-size: 0.65rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.1);
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.sort-arrows {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sort-arrow-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px; height: 18px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.15s;
}

.sort-arrow-btn:hover:not(:disabled) {
  background: var(--nav-bg-hover);
  color: var(--nav-text-hover);
  border-color: var(--card-border);
}

.sort-arrow-btn:disabled { opacity: 0.25; cursor: not-allowed; }
.sort-arrow-btn svg { width: 12px; height: 12px; }

/* ===== Menu Editor Grid ===== */
.menu-tab {
  padding: 0 !important;
  height: 100%;
}

.btn-secondary-sm {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: 2px solid var(--card-border);
  border-radius: 8px;
  background: var(--card-bg);
  color: var(--text);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-secondary-sm:hover {
  background: var(--nav-bg-hover);
}

.btn-primary-sm {
  flex: 1;
  padding: 0.5rem 0.75rem;
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ov-bg);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-primary-sm:hover {
  filter: brightness(1.1);
}

.btn-danger-sm {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: none;
  border-radius: 8px;
  background: var(--error);
  color: white;
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  transition: all 0.15s;
}

.btn-danger-sm:hover {
  filter: brightness(1.1);
}

/* ===== Avatar ===== */
.avatar-preview {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s;
}

.avatar-preview:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.avatar-preview img { width: 100%; height: 100%; object-fit: cover; }

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--input-bg);
  color: var(--text-muted);
}

.avatar-placeholder svg { width: 24px; height: 24px; }

/* ===== History Dropdown ===== */
.history-input-wrap { position: relative; }

.history-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  background: var(--nav-bg);
  border: 1px solid var(--nav-border);
  border-radius: 10px;
  overflow: hidden;
  z-index: 10;
  box-shadow: 0 12px 40px var(--shadow-xl);
}

.history-item {
  padding: 8px 12px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.15s;
}

.history-item:hover {
  background: var(--nav-bg-hover);
  color: var(--text-primary);
}

/* ===== AI ===== */
.ai-status-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 12px;
  margin-bottom: 16px;
}

.ai-status-bar.enabled {
  background: rgba(16, 185, 129, 0.06);
  border-color: rgba(16, 185, 129, 0.12);
}

.ai-status-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: var(--toggle-dot);
  flex-shrink: 0;
}

.ai-status-bar.enabled .ai-status-dot {
  background: var(--accent);
  animation: breathe 2s ease-in-out infinite;
}

@keyframes breathe {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.2); }
}

.ai-status-text { font-size: 0.8rem; color: var(--text-secondary); }
.ai-status-bar.enabled .ai-status-text { color: var(--accent); }

/* AI 诊断按钮 + 报告面板 */
.ai-diag-btn {
  margin-left: auto;
  padding: 5px 12px;
  font-size: 0.75rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  color: var(--text);
  cursor: pointer;
  transition: all 0.15s;
}
.ai-diag-btn:hover:not(:disabled) {
  background: var(--bg-hover);
  border-color: var(--accent);
  color: var(--accent);
}
.ai-diag-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ai-diag-panel {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 16px;
  font-size: 0.8rem;
}
.ai-diag-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.ai-diag-title {
  font-weight: 600;
  color: var(--text);
}
.ai-diag-time {
  font-size: 0.7rem;
  color: var(--text-tertiary);
}
.ai-diag-close {
  margin-left: auto;
  padding: 3px 10px;
  font-size: 0.7rem;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 4px;
  color: var(--text-secondary);
  cursor: pointer;
}
.ai-diag-close:hover { color: var(--text); }

.ai-diag-summary {
  padding: 8px 12px;
  border-radius: 6px;
  margin-bottom: 8px;
  font-weight: 500;
}
.diag-ok {
  background: rgba(16, 185, 129, 0.1);
  color: var(--success);
  border: 1px solid rgba(16, 185, 129, 0.2);
}
.diag-fail {
  background: rgba(239, 68, 68, 0.1);
  color: var(--danger, #ef4444);
  border: 1px solid rgba(239, 68, 68, 0.2);
}

.ai-diag-note {
  font-size: 0.7rem;
  color: var(--text-tertiary);
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 10px;
}
.ai-diag-note code {
  background: var(--bg-tertiary);
  padding: 1px 4px;
  border-radius: 3px;
  font-family: ui-monospace, monospace;
  font-size: 0.7rem;
}

.ai-diag-table-wrap {
  overflow-x: auto;
  margin-bottom: 10px;
}
.ai-diag-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}
.ai-diag-table th,
.ai-diag-table td {
  padding: 6px 8px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
.ai-diag-table th {
  color: var(--text-tertiary);
  font-weight: 500;
  white-space: nowrap;
}
.ai-diag-name {
  font-family: ui-monospace, monospace;
  color: var(--text);
  white-space: nowrap;
}
.diag-ok-cell { color: var(--success); }
.diag-fail-cell { color: var(--danger, #ef4444); }

.ai-diag-detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ai-diag-detail-item {
  padding: 6px 10px;
  background: var(--bg-tertiary);
  border-radius: 6px;
  font-size: 0.7rem;
}
.ai-diag-detail-name {
  font-family: ui-monospace, monospace;
  color: var(--text-secondary);
  margin-bottom: 3px;
}
.ai-diag-error {
  color: var(--danger, #ef4444);
}
.ai-diag-body {
  color: var(--text);
  word-break: break-all;
  white-space: pre-wrap;
}

.ai-features-list { display: flex; flex-direction: column; gap: 10px; }

.ai-feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 10px;
}

.ai-feature-icon {
  width: 32px; height: 32px;
  border-radius: 8px;
  background: var(--accent-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ai-feature-icon svg { width: 16px; height: 16px; color: var(--accent); }

.ai-feature-name { font-size: 0.8125rem; font-weight: 500; color: var(--text-primary); }
.ai-feature-desc { font-size: 0.7rem; color: var(--text-secondary); margin-top: 1px; }

.api-key-input-wrapper {
  display: flex;
  gap: 8px;
  align-items: center;
}

.api-key-input-wrapper .setting-input { flex: 1; }

.btn-toggle-visibility {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-toggle-visibility:hover {
  color: var(--accent);
  border-color: var(--accent-border);
}

.btn-toggle-visibility svg { width: 18px; height: 18px; }

.advanced-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 0.75rem;
  cursor: pointer;
  padding: 6px 0;
  transition: color 0.2s;
  font-family: inherit;
}

.advanced-toggle:hover { color: var(--text-primary); }
.advanced-toggle svg { width: 12px; height: 12px; }

.prompt-card { margin-top: 16px; }

.check-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.check-label { font-size: 0.8125rem; color: var(--text-primary); }

/* ===== About ===== */
.about-logo-area { text-align: center; padding: 16px 0; }

.about-logo-icon {
  width: 56px; height: 56px;
  background: linear-gradient(135deg, var(--accent-bg), rgba(6, 182, 212, 0.08));
  border: 1px solid var(--accent-border);
  border-radius: 16px;
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto 12px;
}

.about-logo-icon svg { width: 28px; height: 28px; color: var(--accent); }

.about-title { font-size: 1.05rem; font-weight: 700; color: var(--text-primary); }
.about-version {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 4px;
  font-family: 'SF Mono', Monaco, monospace;
}

.about-info-grid { display: grid; gap: 2px; margin-top: 16px; }

.about-row {
  display: flex; justify-content: space-between;
  padding: 10px 14px;
  background: var(--card-bg);
  border-radius: 8px;
  font-size: 0.8rem;
}

.about-row .label { color: var(--text-secondary); }
.about-row .value { color: var(--text-primary); font-weight: 500; }

.about-github-link {
  display: flex; align-items: center; justify-content: center; gap: 8px;
  margin-top: 16px; padding: 10px;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 10px;
  color: var(--text-secondary);
  text-decoration: none;
  font-size: 0.8125rem;
  transition: all 0.2s;
}

.about-github-link:hover { background: var(--nav-bg-hover); color: var(--nav-text-hover); }
.about-github-link svg { width: 16px; height: 16px; }

.about-license {
  text-align: center; font-size: 0.7rem;
  color: var(--text-muted);
  margin-top: 16px; padding-top: 16px;
  border-top: 1px solid var(--row-divider);
}

/* ===== Modal Transition ===== */
.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .nav-settings-modal,
.modal-leave-to .nav-settings-modal {
  transform: scale(0.95) translateY(20px);
}

/* ===== Responsive ===== */
@media (max-width: 900px) {
  .nav-settings-overlay { inset: 0; border-radius: 0; }
  .nav-settings-modal { flex-direction: column; border-radius: 0; }
  .settings-sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid var(--sidebar-border);
    padding: 16px;
  }
  .settings-sidebar.collapsed {
    width: 100%;
    min-width: unset;
    padding: 16px;
  }
  .settings-sidebar.collapsed .sidebar-title,
  .settings-sidebar.collapsed .nav-tab-btn span {
    display: revert;
  }
  .settings-sidebar.collapsed .nav-tab-btn {
    justify-content: flex-start;
    padding: 10px 14px;
    gap: 10px;
  }
  .settings-sidebar.collapsed .nav-tab-btn.active::before {
    left: -16px;
  }
  .sidebar-nav { flex-direction: row; overflow-x: auto; padding-top: 8px; gap: 4px; }
  .nav-tab-btn { white-space: nowrap; flex-shrink: 0; width: auto; }
  .nav-tab-btn::before { display: none; }
  .settings-content { padding: 20px; }
      .settings-grid { grid-template-columns: 1fr; }
  .bookmark-usage { display: none; }
  .custom-select-filter { width: 170px; }
}

/* 窄屏：精确时刻与今/周/共挤不下，先收起计数，保留名称与时间 */
@media (max-width: 640px) {
  .click-row { gap: 6px; }
  .click-row-stats { display: none; }
  .click-row-last { width: auto; }
}

/* ===== Bookmark Tab ===== */
.bookmark-tab {
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.bookmark-panel-header {
  /* 标题与副标题已并成一行；下面紧跟的是死链统计这种「元信息」行，
     不是卡片内容，所以间距收窄到 8px，避免标题与统计之间留一条空带 */
  margin-bottom: 8px;
}
.bookmark-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

/* 顶部操作行统一控件高度：排序下拉 / 从未打开 / 新增 三者同高，
   否则「新增」按钮按自身 padding 撑到 35px，整行跟着变高 */
.bookmark-header-actions .bookmark-sort-select,
.bookmark-header-actions .bookmark-unused-toggle,
.bookmark-header-actions .btn-primary-sm {
  height: 30px;
  box-sizing: border-box;
}
.bookmark-header-actions .bookmark-unused-toggle {
  padding: 0 2px;
}
.bookmark-header-actions .btn-primary-sm {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  padding: 0 12px;
  border-width: 1px;
  font-size: 0.75rem;
}

.bookmark-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid var(--card-border);
}

/* 搜索框与分类筛选同高（原来 35px vs 29px，靠 padding 拼出来的差异） */
.bookmark-toolbar .bookmark-search-wrap,
.bookmark-toolbar .filter-select-input {
  height: 32px;
  box-sizing: border-box;
}
.bookmark-toolbar.elevated {
  position: relative;
  z-index: 2;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}
.bookmark-search-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 8px;
  transition: all 0.2s;
}
.bookmark-search-wrap:focus-within {
  border-color: var(--accent-border);
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.06);
}
.bookmark-search-wrap svg {
  color: var(--text-muted);
  flex-shrink: 0;
}
.bookmark-search-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--text-primary);
  font-size: 0.8125rem;
  font-family: inherit;
}

.bookmark-search-input::placeholder {
  color: var(--input-placeholder);
}

.bookmark-search-clear {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  flex-shrink: 0;
}

.bookmark-search-clear svg {
  width: 13px;
  height: 13px;
}

.bookmark-search-clear:hover svg {
  color: var(--text);
}
.custom-select-filter {
  position: relative;
  width: 230px;
  flex-shrink: 0;
}

.filter-select-input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 6px 28px 6px 10px;
  font-size: 0.75rem;
  font-family: inherit;
  color: var(--input-text);
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 8px;
  outline: none;
  transition: border-color 0.2s;
}

.filter-select-input::placeholder {
  color: var(--input-placeholder);
}

.filter-select-input::-webkit-search-cancel-button,
.filter-select-input::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

.filter-select-input:focus,
.custom-select-filter.open .filter-select-input {
  border-color: var(--accent-border);
}

.filter-select-input.has-value {
  padding-right: 46px;
}

.filter-select-clear {
  position: absolute;
  top: 50%;
  right: 26px;
  width: 16px;
  height: 16px;
  margin-top: -8px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 50%;
  color: var(--text-muted);
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
}

.filter-select-clear:hover {
  color: var(--text);
  background: var(--bg-secondary);
}

.filter-select-clear svg {
  width: 11px;
  height: 11px;
}

.filter-select-arrow {
  position: absolute;
  top: 50%;
  right: 10px;
  margin-top: -7px;
  width: 14px;
  height: 14px;
  stroke-width: 2;
  color: var(--text-muted);
  pointer-events: none;
  transition: transform 0.2s;
}

.custom-select-filter.open .filter-select-arrow {
  transform: rotate(180deg);
}

.filter-select-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin-top: 4px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  z-index: 100;
  max-height: 220px;
  overflow-y: auto;
}

.filter-select-empty {
  padding: 10px 12px;
  font-size: 0.75rem;
  color: var(--text-tertiary);
}

.filter-select-option {
  padding: 8px 12px;
  font-size: 0.75rem;
  color: var(--text);
  cursor: pointer;
  transition: background 0.15s;
}

.filter-select-option:hover {
  background: var(--bg-secondary);
}

.filter-select-option.active {
  color: var(--accent);
  font-weight: 600;
}
.bookmark-list {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  min-height: 0;
}
.bookmark-load-more {
  height: 4px;
}
.bookmark-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0 4px;
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--bg);
  cursor: pointer;
  user-select: none;
}
.bookmark-group-header .group-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bookmark-group-header .group-header-bar {
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: var(--accent);
  flex-shrink: 0;
}
.bookmark-group-header .group-header-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.01em;
}
.bookmark-group-header .group-header-count {
  font-size: 0.65rem;
  color: var(--text-muted);
  background: var(--bg-secondary);
  padding: 1px 6px;
  border-radius: 6px;
  font-weight: 500;
}
.bookmark-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 5px 0;
  border-bottom: 1px solid var(--row-divider);
  transition: background 0.15s;
}
.bookmark-item:hover {
  background: var(--card-hover-bg);
}
.bookmark-item.selected {
  background: var(--accent-bg);
}
.bookmark-checkbox {
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: var(--accent);
}
.bookmark-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.bookmark-icon img {
  width: 16px;
  height: 16px;
  border-radius: 2px;
}
.bookmark-icon .letter-icon {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  background: var(--bg-tertiary);
  color: var(--text-tertiary);
  font-size: 0.7rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  text-transform: uppercase;
}
.bookmark-info {
  flex: 1;
  min-width: 0;
}
.bookmark-meta-line {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
  line-height: 1.3;
}
.bookmark-meta-line .bookmark-link-dot {
  align-self: center;
  margin-right: -4px;
}
.bookmark-meta-line .bookmark-url {
  flex: 0 1 auto;
  min-width: 0;
}
.bookmark-name {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bookmark-url {
  font-size: 0.7rem;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bookmark-category-path {
  font-size: 0.7rem;
  color: var(--text-muted);
  white-space: nowrap;
  flex-shrink: 0;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bookmark-usage {
  font-size: 0.7rem;
  color: var(--text-secondary);
  white-space: nowrap;
  flex-shrink: 0;
}
.bookmark-usage.is-empty {
  color: var(--text-tertiary);
}
.bookmark-sort-select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  font-size: 0.75rem;
  cursor: pointer;
  flex-shrink: 0;
}
.bookmark-unused-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
}
.bookmark-unused-toggle input {
  accent-color: var(--accent);
}
.bookmark-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}
.bookmark-action-btn {
  padding: 4px 8px;
  background: transparent;
  border: 1px solid var(--card-border);
  border-radius: 6px;
  color: var(--text-secondary);
  font-size: 0.7rem;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.bookmark-action-btn:hover {
  background: var(--nav-bg-hover);
  color: var(--text-primary);
}
.bookmark-action-delete:hover {
  background: color-mix(in srgb, var(--error) 12%, transparent);
  border-color: color-mix(in srgb, var(--error) 22%, transparent);
  color: var(--error);
}
.bookmark-empty {
  padding: 3rem 1rem;
  text-align: center;
  color: var(--text-muted);
}
.bookmark-empty p {
  font-size: 0.875rem;
}
.bookmark-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0.75rem 0;
  border-top: 1px solid var(--card-border);
  background: var(--card-bg);
}
.bookmark-selected-count {
  font-size: 0.75rem;
  color: var(--accent);
  font-weight: 600;
}
.bookmark-batch-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  min-width: 0;
  margin-left: auto;
}
.bookmark-batch-actions .btn-secondary-sm,
.bookmark-batch-actions .btn-danger-sm,
.bookmark-batch-actions .btn-primary-sm {
  flex: none;
  white-space: nowrap;
  width: auto;
}
.bookmark-move-select {
  padding: 4px 8px;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 6px;
  color: var(--text-primary);
  font-size: 0.75rem;
  font-family: inherit;
  cursor: pointer;
  outline: none;
  max-width: 120px;
}

/* ===== Trend tab ===== */
.trend-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}
.trend-year-group {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.trend-granularity-group {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
.trend-year-btn {
  padding: 4px 14px;
  border-radius: 9999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.8rem;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}
.trend-year-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.trend-year-btn.active {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
}
.trend-granularity-btn {
  padding: 6px 16px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-size: 0.85rem;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}
.trend-granularity-btn:hover {
  border-color: var(--accent);
  color: var(--accent);
}
.trend-granularity-btn.active {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
}
.trend-stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}
.trend-stat-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 8px;
  border-radius: 10px;
  background: var(--card-bg);
  border: 1px solid var(--border);
}
.trend-stat-value {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--text);
}
.trend-stat-value.accent {
  color: var(--accent);
}
.trend-stat-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 2px;
}
.click-stat-sub {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-tertiary);
}
.click-section {
  margin-bottom: 22px;
}
.click-section-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}
.click-section-head h3 {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text);
}
.click-section-head span {
  font-size: 0.7rem;
  color: var(--text-tertiary);
}
.click-list-controls {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
.click-search {
  width: 160px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  color: var(--text);
  font-size: 0.75rem;
  outline: none;
}
.click-search:focus {
  border-color: var(--accent);
}
.click-sort {
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  color: var(--text);
  font-size: 0.75rem;
  cursor: pointer;
}
.click-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--card-bg);
  overflow: hidden;
}
.click-item {
  display: flex;
  flex-direction: column;
}
.click-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
  color: var(--text);
  font-size: 0.8rem;
  cursor: pointer;
  transition: background 0.15s ease;
}
.click-item:last-child .click-row {
  border-bottom: none;
}
.click-row.expanded {
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}
.click-row-open,
.click-row-chevron {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-tertiary);
}
.click-row-open {
  cursor: pointer;
}
.click-row-open:hover {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
}
.click-row-chevron {
  font-size: 0;
  transition: transform 0.2s ease, color 0.2s ease;
}
.click-row-chevron.open {
  transform: rotate(90deg);
  color: var(--accent);
}
.click-trend {
  padding: 10px 12px 12px 40px;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--accent) 4%, transparent);
}
.click-item:last-child .click-trend {
  border-bottom: none;
}
.click-trend-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-bottom: 8px;
  font-size: 0.72rem;
  color: var(--text-secondary);
}
.click-trend-peak {
  color: var(--accent);
  font-weight: 600;
}
.click-trend-svg {
  display: block;
  width: 100%;
  height: 56px;
}
.click-trend-svg rect {
  fill: color-mix(in srgb, var(--accent) 55%, transparent);
}
.click-trend-svg rect.peak {
  fill: var(--accent);
}
.click-trend-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 0.68rem;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
}
.click-row:hover {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}
.click-rank {
  width: 16px;
  flex-shrink: 0;
  font-size: 0.7rem;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
}
.click-row-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  overflow: hidden;
  background: var(--bg-secondary);
}
.click-row-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.click-letter {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--accent);
  color: #fff;
  font-size: 0.65rem;
  font-weight: 700;
}
.click-row-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.click-row-stats {
  flex-shrink: 0;
  display: inline-flex;
  gap: 10px;
  font-size: 0.72rem;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.click-row-stats .zero {
  color: var(--text-tertiary);
}
.click-row-total {
  font-weight: 600;
  color: var(--accent);
}
.click-row-last {
  flex-shrink: 0;
  width: 124px;
  text-align: right;
  font-size: 0.7rem;
  color: var(--text-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.click-empty {
  margin: 0;
  padding: 14px 12px;
  border: 1px dashed var(--border);
  border-radius: 10px;
  font-size: 0.75rem;
  color: var(--text-tertiary);
  text-align: center;
}
.trend-chart-wrap {
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 24px;
  overflow-x: auto;
  overflow-y: hidden;
  -webkit-overflow-scrolling: touch;
}
.trend-chart-wrap::-webkit-scrollbar {
  height: 6px;
}
.trend-chart-wrap::-webkit-scrollbar-track {
  background: transparent;
}
.trend-chart-wrap::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 3px;
}
.trend-chart-wrap::-webkit-scrollbar-thumb:hover {
  background: var(--text-secondary);
}
.trend-chart-svg {
  display: block;
  height: auto;
}
.trend-bar {
  transition: opacity 0.15s;
  cursor: pointer;
}
.trend-bar:hover {
  opacity: 0.7;
}
.trend-bar-group.active .trend-bar {
  fill: var(--primary);
  opacity: 1;
}
.trend-bar-group:not(.active) .trend-bar {
  fill: var(--accent);
}
.trend-chart-empty {
  text-align: center;
  padding: 40px 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
}
.trend-timeline {
  display: flex;
  flex-direction: column;
}
.timeline-date-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 2;
}
.timeline-date {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text);
}
.timeline-badge {
  background: color-mix(in srgb, var(--accent) 15%, transparent);
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 10px;
}
.timeline-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid var(--border);
}
.timeline-item:last-child {
  border-bottom: none;
}
.timeline-item:hover {
  background: color-mix(in srgb, var(--accent) 6%, transparent);
}
.timeline-time {
  font-size: 0.8rem;
  color: var(--text-secondary);
  width: 38px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}
.timeline-icon {
  width: 20px;
  height: 20px;
  border-radius: 4px;
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.timeline-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.timeline-letter-icon {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
}
.timeline-info {
  flex: 1;
  min-width: 0;
}
.timeline-name {
  font-size: 0.85rem;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.timeline-meta {
  display: inline-block;
  font-size: 0.7rem;
  color: var(--text-secondary);
  padding: 1px 8px;
  border: 1px solid var(--border);
  border-radius: 9999px;
  background: color-mix(in srgb, var(--bg-secondary) 60%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  margin-top: 2px;
}
.trend-back-top {
  position: fixed;
  right: 36px;
  bottom: 36px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px color-mix(in srgb, var(--accent) 40%, transparent);
  transition: all 0.2s;
  z-index: 999;
}
.trend-back-top:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--accent) 50%, transparent);
}
.trend-back-top svg {
  width: 18px;
  height: 18px;
}
.trend-filter-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  margin-bottom: 8px;
  background: color-mix(in srgb, var(--primary) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--primary) 25%, transparent);
  border-radius: 10px;
}
.trend-filter-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--primary);
}
.trend-filter-chip svg {
  flex-shrink: 0;
}
.trend-filter-count {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary);
  background: var(--bg-secondary);
  padding: 0 6px;
  border-radius: 6px;
}
.trend-filter-clear {
  margin-left: auto;
  padding: 4px 12px;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--primary) 25%, transparent);
  background: transparent;
  color: var(--primary);
  font-size: 0.8rem;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}
.trend-filter-clear:hover {
  background: color-mix(in srgb, var(--primary) 12%, transparent);
}

/* ===== 死链检测 ===== */
.link-health-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 0 0 8px;
}

.link-health-stat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.link-health-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.link-health-sep {
  color: var(--text-tertiary);
}

.link-health-when {
  color: var(--text-tertiary);
}

.link-health-error {
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
  font-size: 12px;
  color: var(--error);
}

.link-health-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* 状态筛选胶囊与「重新检测」同高，避免按钮把统计行撑高 */
.link-health-actions .btn-secondary-sm {
  flex: 0 0 auto;
  height: 26px;
  padding: 0 10px;
  border-width: 1px;
  font-size: 12px;
  line-height: 1;
}

.link-health-chip {
  height: 26px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  border-radius: 9999px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s;
}

.link-health-chip.active {
  background: color-mix(in srgb, var(--primary) 14%, transparent);
  border-color: color-mix(in srgb, var(--primary) 40%, transparent);
  color: var(--primary);
}

.link-health-install-text {
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-secondary);
}

.link-health-install-steps {
  margin-top: 10px;
  padding-left: 18px;
  font-size: 12px;
  line-height: 1.8;
  color: var(--text-secondary);
}
</style>

<style>
/* Non-scoped: <option> elements don't inherit scoped data-v attributes */
.bookmark-move-select option,
.dialog-bookmark .setting-input option,
.dialog-menu .setting-input option {
  background: var(--bg);
  color: var(--text);
}

/* Unified search field dropdown styles (shared with NavSearch.vue) */
/* Uses global CSS variables (--text-tertiary, --bg-secondary, --border, --success, --text) */
/* because Teleported elements don't inherit scoped CSS variable definitions */
.search-field-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-field-btn {
  background: none;
  border: none;
  outline: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: 6px;
  color: var(--text-tertiary);
  transition: all 0.2s;
  font-size: 0.8rem;
}

.search-field-btn:hover {
  color: var(--success);
  background: color-mix(in srgb, var(--success) 12%, transparent);
}

.search-field-btn.active {
  color: var(--success);
  background: color-mix(in srgb, var(--success) 15%, transparent);
}

.search-field-label {
  font-size: 0.75rem;
  line-height: 1;
}

.search-field-dropdown {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 6px;
  min-width: 120px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.15);
}

.search-field-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 0.85rem;
  color: var(--text);
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
  white-space: nowrap;
}

.search-field-option:hover {
  background: color-mix(in srgb, var(--success) 10%, transparent);
}

.search-field-option.active {
  color: var(--success);
}

.field-radio {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--text-tertiary);
  flex-shrink: 0;
  transition: all 0.2s;
}

.field-radio.checked {
  border-color: var(--success);
  background: var(--success);
  box-shadow: inset 0 0 0 3px var(--bg-secondary);
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* Non-scoped: Teleported dropdown needs these */
.api-examples {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.example-api-btn {
  flex: 1;
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--ov-border);
  background: var(--ov-card-bg);
  color: var(--text-secondary);
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
  text-align: center;
}

.example-api-btn:hover {
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  border-color: color-mix(in srgb, var(--accent) 30%, transparent);
  color: var(--accent);
}
</style>
