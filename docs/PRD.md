# Modern Snake

## Product Requirements Document

**Document Version:** 1.0
**Product Type:** Casual Arcade Game
**Platform:** Desktop Web / Mobile Web
**Primary Audience:** Casual players / Arcade game players
**Core Session:** 1–5 minutes
**Product Philosophy:** Easy to understand, difficult to master

---

# 1. Product Overview

## 1.1 Product Name

**Modern Snake**

暫定名稱，可由視覺設計階段重新命名。

---

## 1.2 Product Vision

重新詮釋經典 Snake Game。

保留 Snake 最核心的遊戲循環：

> Move → Eat → Grow → Become Faster → Avoid Collision → Die → Retry

但透過現代遊戲設計加入：

* 現代化視覺
* 流暢操作
* Game Feel
* 動畫
* 音效
* 完整 Game State
* High Score
* Responsive Design
* Pause / Resume
* Mobile Control
* 清楚的 Feedback
* 完整的 UX

最終目標不是製作一個「Snake 程式範例」，而是製作一款**玩家可以直接遊玩的完整 Casual Arcade Game**。

---

# 2. Product Goals

## P0 — Core Goals

### G1. 玩家能在 5 秒內理解遊戲

玩家不需要閱讀長篇說明即可理解：

> 控制蛇 → 吃食物 → 變長 → 不要撞到自己或牆

Snake 最有價值的 onboarding 應該是透過 gameplay 本身完成，而不是讓玩家先讀大量 tutorial。

---

### G2. 操作必須具有即時性

玩家按下方向鍵後，遊戲必須立即且可預期地反應。

Input → Game State → Visual Feedback

三者不能產生令人困惑的延遲。

---

### G3. 建立「再玩一次」循環

Game Over 後：

> Retry → 立即開始下一局

不能讓玩家經過：

> Game Over → Loading → Menu → Confirmation → Start

過多步驟。

核心 UX：

> Death → Score → Retry

---

### G4. 建立清楚的難度曲線

玩家表現越好：

* Snake 越長
* 可用空間越少
* 移動速度逐漸增加
* 決策時間縮短

難度應該與玩家實際成功程度連動，而不是單純按照時間突然提高。這也是 Snake 核心設計中非常重要的 difficulty curve。

---

### G5. 讓「簡單玩法」具有高完成度

不追求大量 Feature。

優先順序：

```text
Core Gameplay
    ↓
Game Feel
    ↓
UX
    ↓
Visual Polish
    ↓
Additional Features
```

---

# 3. Non-Goals

第一版不包含：

* Multiplayer
* Online leaderboard
* Account system
* Cloud save
* PvP
* Story mode
* Character progression
* In-app purchase
* Advertisement
* Complex inventory
* Backend

原因：

這是一款以**核心 gameplay quality**為優先的 Casual Arcade Game。

---

# 4. Target Player

## Primary Persona

### Casual Player

特徵：

* 不一定是遊戲玩家
* 希望快速開始
* 喜歡短時間遊玩
* 不想閱讀複雜規則
* 希望「死了可以馬上再玩」

---

## Secondary Persona

### Arcade / Retro Game Player

特徵：

* 熟悉 Snake
* 重視操作手感
* 追求 High Score
* 喜歡挑戰自己的紀錄

---

# 5. Core Game Loop

整個產品最重要的循環：

```text
                    ┌───────────────┐
                    │   Main Menu   │
                    └───────┬───────┘
                            │
                           Play
                            ↓
                    ┌───────────────┐
                    │     Ready     │
                    └───────┬───────┘
                            │
                         Start
                            ↓
                    ┌───────────────┐
                    │    Playing    │
                    └───────┬───────┘
                            │
                 ┌──────────┴──────────┐
                 ↓                     ↓
             Eat Food              Collision
                 │                     │
                 ↓                     ↓
           Grow + Score           Game Over
                 │                     │
                 └──────────┐          │
                            │          │
                            ↓          ↓
                         Continue    Retry
                            │          │
                            └────┬─────┘
                                 ↓
                              Playing
```

---

# 6. Core Gameplay

## 6.1 Board

遊戲使用 Grid-based Board。

Board 包含：

* 固定 Width
* 固定 Height
* Grid Cell

Snake 的所有移動都以 Grid 為單位。

---

## 6.2 Snake

Snake 至少包含：

```text
Head
Body
Tail
Direction
Length
```

Snake 必須持續移動。

玩家不能讓 Snake 停止。

---

# 7. Movement

## 7.1 Supported Directions

```text
UP
DOWN
LEFT
RIGHT
```

---

## 7.2 Keyboard

Desktop 支援：

```text
↑
↓
←
→
```

以及：

```text
W
A
S
D
```

---

## 7.3 Reverse Direction

禁止：

```text
RIGHT → LEFT
LEFT → RIGHT
UP → DOWN
DOWN → UP
```

如果玩家輸入非法反方向：

> Ignore Input

不要讓 Snake 立即反向導致不合理死亡。

---

# 8. Input Buffering

如果玩家在同一個 movement interval 中快速輸入：

```text
UP → LEFT
```

系統應該合理處理 input queue，而不是因為 timing 導致：

* Input Lost
* Invalid Turn
* Random Death

Input handling 應與 rendering 解耦。

成熟的 Snake implementation 也會將 input buffering 視為提升控制 responsiveness 的重要機制。

---

# 9. Food

## 9.1 Food Spawn

Food 隨機生成。

必須滿足：

```text
Food Position ≠ Snake Body Position
```

---

## 9.2 Eating

當：

```text
Snake Head == Food
```

觸發：

```text
Score + 1
Snake Length + 1
Spawn New Food
Increase Difficulty
Play Eat Feedback
```

---

# 10. Score System

## Current Score

每吃一個 Food：

```text
Score += 1
```

---

## High Score

保存玩家歷史最高分。

Persistence：

```text
localStorage
```

---

## New High Score

如果：

```text
Current Score > High Score
```

則：

```text
High Score = Current Score
```

Game Over 時顯示：

> NEW HIGH SCORE!

---

# 11. Difficulty System

第一版採用 Dynamic Difficulty。

基本原則：

> 玩家成功 → 遊戲逐漸變難

而不是：

> 經過固定時間 → 突然變難

---

## Difficulty Variables

主要控制：

### Movement Speed

初始：

> Slow / Beginner Friendly

隨 Score 增加：

> Gradually Faster

---

## Recommended Curve

實際數值由 Gameplay Testing 調整。

例如：

```text
Score 0–4
→ Beginner

Score 5–9
→ Normal

Score 10–19
→ Fast

Score 20+
→ Expert
```

但不要讓速度突然跳升。

應使用：

```text
Gradual Curve
```

---

# 12. Collision System

## 12.1 Wall Collision

如果：

```text
Head.x < 0
Head.x >= BoardWidth
Head.y < 0
Head.y >= BoardHeight
```

則：

```text
Game Over
```

第一版不採用 Wrap Around。

---

# 13. Self Collision

如果：

```text
Snake Head == Snake Body
```

則：

```text
Game Over
```

---

# 14. Collision Priority

每一個 Game Tick 的處理順序：

```text
1. Read Input
2. Calculate Next Head Position
3. Check Wall Collision
4. Check Self Collision
5. Check Food Collision
6. Update Snake
7. Update Score
8. Spawn Food
9. Update Difficulty
10. Render
11. Trigger Feedback
```

實際實作可以依架構調整，但必須確保 gameplay state deterministic。

---

# 15. Game States

Game 必須採用明確 State Machine。

## States

```text
BOOT
MENU
READY
PLAYING
PAUSED
GAME_OVER
```

---

# 16. BOOT

用途：

* Initialize application
* Load assets
* Initialize audio
* Load High Score
* Prepare game engine

完成後：

```text
BOOT → MENU
```

---

# 17. MAIN MENU

包含：

### Logo

Modern Snake

### Primary CTA

```text
PLAY
```

### High Score

```text
HIGH SCORE
0000
```

### Controls

簡單顯示：

```text
WASD / ARROW KEYS
```

Mobile 則顯示：

```text
SWIPE TO MOVE
```

---

# 18. READY STATE

按下 Play 後：

```text
3
2
1
GO!
```

但倒數不能太長。

建議：

```text
3 → 2 → 1 → GO
```

總時間約：

> 1–2 秒

目的：

* 建立期待
* 讓玩家準備
* 避免遊戲突然開始

---

# 19. PLAYING HUD

遊戲畫面至少包含：

```text
┌─────────────────────────────┐
│ SCORE  0012     HIGH  0058  │
│                             │
│                             │
│        GAME BOARD           │
│                             │
│                             │
│                             │
│                    PAUSE    │
└─────────────────────────────┘
```

---

# 20. Pause

玩家可以：

```text
Space
```

或點擊：

```text
Pause Button
```

進入：

```text
PAUSED
```

---

## Pause Menu

提供：

```text
RESUME
RESTART
MAIN MENU
```

遊戲中的 Snake 必須完全停止：

* Movement
* Timer
* Input-driven movement
* Gameplay progression

但 UI 必須仍可操作。

---

# 21. Game Over

碰撞後：

```text
PLAYING
   ↓
GAME OVER
```

Snake 停止。

畫面顯示：

```text
GAME OVER

SCORE
0018

HIGH SCORE
0042
```

如果創新高：

```text
NEW HIGH SCORE!
```

---

# 22. Game Over CTA

Primary：

```text
PLAY AGAIN
```

Secondary：

```text
MAIN MENU
```

---

# 23. Game Feel

這是本產品的 P1 Feature。

---

## Food Feedback

玩家吃到 Food：

```text
Food disappears
↓
Particle / Scale effect
↓
Score feedback
↓
Snake grows
```

要求：

> Feedback 必須在吃到 Food 的瞬間發生。

Snake 的經典魅力之一，就是「吃到 → 變長 → 難度提高」的因果關係非常直接。

---

## Score Popup

例如：

```text
+1
```

短暫浮現。

---

## Snake Growth

不要只讓 body 突然多一格。

可以使用：

* Scale
* Glow
* Subtle interpolation

讓成長更有生命感。

---

# 24. Game Over Feedback

觸發：

* Snake hit effect
* Screen shake（輕微）
* Short freeze frame（可選）
* Sound
* Game Over transition

不要過度誇張。

Game Over 必須讓玩家清楚理解：

> 「我死了。」

而不是：

> 「是不是畫面卡住？」

---

# 25. Audio

## Sound Effects

至少：

```text
UI Click
Game Start
Food Eat
Game Over
Pause
New High Score
```

---

## Audio Settings

至少提供：

```text
Sound ON / OFF
```

如果沒有音效素材，可使用 Web Audio API 產生簡單 procedural sound。

---

# 26. Visual Direction

推薦：

## Neon Arcade / Modern Retro

核心概念：

> Classic Snake × Modern Arcade

---

## Visual Characteristics

### Background

深色。

### Snake

具有辨識度的亮色。

### Food

與 Snake 有明顯 contrast。

### Board

具有 subtle grid。

---

# 27. UI Design

UI 不應該看起來像：

> HTML Demo

應該有：

* Design System
* Button hierarchy
* Typography
* Spacing
* Border
* Shadow
* Animation

---

# 28. Responsive Design

## Desktop

主要使用：

```text
Keyboard
```

---

## Mobile

主要使用：

```text
Swipe
```

可選：

```text
Virtual D-Pad
```

---

# 29. Accessibility

至少支援：

* Keyboard navigation
* Visible focus
* High contrast
* Reduced Motion
* 不只依賴顏色傳達狀態

---

# 30. Persistence

第一版只保存：

```text
High Score
Sound Setting
```

使用：

```text
localStorage
```

---

# 31. Edge Cases

必須處理：

### E01

Food 生成位置與 Snake 重疊。

→ 必須重新生成。

### E02

Board 幾乎被 Snake 填滿。

→ Food generation 必須避免 infinite loop。

### E03

玩家快速連續輸入。

→ 使用 Input Buffer / validation。

### E04

Pause 時按方向鍵。

→ 不應改變遊戲狀態。

### E05

Game Over 後按方向鍵。

→ 不應移動 Snake。

### E06

Game Over 後快速按 Restart。

→ 不應建立多個 game loop。

### E07

localStorage 不可用。

→ Game 仍然可以正常遊玩。

### E08

瀏覽器視窗 resize。

→ Game Board 不應破壞 layout。

### E09

Mobile orientation change。

→ UI 必須重新適應。

---

# 32. Performance Requirements

目標：

```text
Stable 60 FPS rendering
```

但 Gameplay movement 不應直接依賴 FPS。

應採用：

```text
Game Timer / Tick
```

控制 Snake movement。

---

# 33. Architecture Requirements

建議至少分離：

```text
Game Engine
├── Game State
├── Game Loop
├── Snake
├── Food
├── Collision
├── Score
├── Difficulty
├── Input
├── Rendering
├── Audio
├── UI
└── Persistence
```

核心 Gameplay Logic 必須能在不依賴 UI 的情況下測試。

---

# 34. Testing Requirements

## Unit Tests

至少測試：

* Movement
* Direction
* Reverse Direction
* Growth
* Food collision
* Wall collision
* Self collision
* Score
* Difficulty
* Game state transitions

---

## Integration Tests

測試：

```text
Start Game
→ Eat Food
→ Grow
→ Score
→ Collision
→ Game Over
→ Restart
```

---

## Manual QA

必須實際遊玩至少：

### Scenario A

新玩家第一次遊玩。

### Scenario B

連續吃 10 個 Food。

### Scenario C

高速移動。

### Scenario D

故意撞牆。

### Scenario E

故意撞自己。

### Scenario F

Pause / Resume。

### Scenario G

Game Over → Retry。

### Scenario H

刷新頁面後確認 High Score。

### Scenario I

Mobile viewport。

---

# 35. Acceptance Criteria

## AC-001 Start

**Given**

玩家位於 Main Menu。

**When**

玩家按下 PLAY。

**Then**

遊戲進入 READY，完成倒數後進入 PLAYING。

---

## AC-002 Movement

**Given**

Game State = PLAYING。

**When**

玩家按下方向鍵。

**Then**

Snake 必須依照合法方向移動。

---

## AC-003 Food

**Given**

Snake Head 接觸 Food。

**Then**

Snake 增長、Score 增加、Food 重新生成。

---

## AC-004 Wall Collision

**Given**

Snake Head 撞擊 Board Boundary。

**Then**

Game State = GAME_OVER。

---

## AC-005 Self Collision

**Given**

Snake Head 接觸 Body。

**Then**

Game State = GAME_OVER。

---

## AC-006 Pause

**Given**

Game State = PLAYING。

**When**

玩家按下 Pause。

**Then**

Game State = PAUSED，Gameplay Timer 停止。

---

## AC-007 Resume

**Given**

Game State = PAUSED。

**When**

玩家按下 Resume。

**Then**

Game State = PLAYING。

---

## AC-008 High Score

**Given**

Current Score > Stored High Score。

**Then**

High Score 更新並持久化。

---

## AC-009 Retry

**Given**

Game State = GAME_OVER。

**When**

玩家按下 PLAY AGAIN。

**Then**

建立新的 Game Session。

---

## AC-010 Responsive

**Given**

玩家使用 Mobile viewport。

**Then**

遊戲 UI 不應 overflow，且玩家可以完成基本操作。

---

# 36. MVP Definition

## MVP 必須包含

```text
✓ Main Menu
✓ Snake Movement
✓ Food
✓ Growth
✓ Collision
✓ Score
✓ High Score
✓ Game Over
✓ Restart
✓ Pause
✓ Responsive Layout
✓ Basic Animation
✓ Basic Sound
```

---

# 37. Post-MVP

未來可考慮：

```text
Daily Challenge
Leaderboard
Achievements
Multiple Skins
Different Maps
Obstacles
Power Ups
Special Food
Combo System
Game Modes
Time Attack
No Walls Mode
Zen Mode
```

但第一版禁止因為這些 Feature 影響 Core Gameplay。

---

# 38. Success Metrics

這不是商業化產品，因此第一階段不以營收為 KPI。

主要使用 Gameplay Metrics：

### M1 — Time to First Input

玩家進入遊戲後：

> ≤ 5 秒開始操作

---

### M2 — Restart Friction

Game Over 到下一局開始：

> ≤ 3 秒

---

### M3 — First Session Completion

玩家至少完成一局。

---

### M4 — Gameplay Stability

正常遊玩過程：

> 0 Critical Bugs

---

# 39. Product Quality Bar

產品不能以：

> 「功能都有」

作為完成標準。

Definition of Done：

```text
Functional
+
Playable
+
Understandable
+
Responsive
+
Visually Coherent
+
Tested
+
Polished
```

只有全部達成，才可以稱為：

> Release Candidate

---

# 40. Product Principle

整個遊戲只遵守一個最高原則：

> **Simple to Learn. Hard to Master. Satisfying to Repeat.**

不要為了「看起來很完整」而增加不必要功能。

Snake 的核心價值來自非常短而清楚的 feedback loop：

> Move → Eat → Grow → Risk → Survive → Die → Retry

所有設計都應該強化這個 Loop。
