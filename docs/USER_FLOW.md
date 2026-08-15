# Modern Snake

## User Flow Specification

---

# 1. Global User Flow

```text
                    ┌──────────────┐
                    │   APP LOAD   │
                    └──────┬───────┘
                           ↓
                    ┌──────────────┐
                    │  INITIALIZE  │
                    └──────┬───────┘
                           ↓
                    ┌──────────────┐
                    │  MAIN MENU   │
                    └──────┬───────┘
                           │
                    ┌──────┴──────┐
                    │             │
                  PLAY         Settings
                    │             │
                    ↓             ↓
                 READY        Settings
                    │             │
                    ↓             │
                 PLAYING ←────────┘
                    │
          ┌─────────┼─────────┐
          │         │         │
        Food      Pause    Collision
          │         │         │
          ↓         ↓         ↓
       Playing    PAUSED   GAME OVER
                    │         │
              ┌─────┼─────┐   │
              │     │     │   │
           Resume Restart Menu│
              │     │     │   │
              ↓     ↓     ↓   │
           Playing Playing Menu│
                              │
                         ┌────┴────┐
                         │         │
                     Play Again  Main Menu
                         │         │
                         ↓         ↓
                      READY      MENU
```

---

# 2. First-Time User Flow

## Step 1 — Launch

玩家開啟遊戲。

System：

```text
Initialize
Load Settings
Load High Score
Prepare Game
```

↓

進入 Main Menu。

---

# 3. Main Menu Flow

畫面：

```text
┌─────────────────────────┐
│                         │
│      MODERN SNAKE       │
│                         │
│      HIGH SCORE         │
│          0024           │
│                         │
│        [ PLAY ]         │
│                         │
│      WASD / ARROWS      │
│                         │
│       ⚙ SETTINGS        │
│                         │
└─────────────────────────┘
```

---

# 4. Play Flow

玩家：

```text
PLAY
 ↓
READY
 ↓
3
 ↓
2
 ↓
1
 ↓
GO
 ↓
PLAYING
```

---

# 5. First Gameplay

玩家第一次控制 Snake。

不顯示：

> 「請按 ↑ 移動」

而是：

```text
Snake 自動開始移動
+
Board 中出現 Food
```

玩家自然理解：

> 我需要控制它去吃那個東西。

這是「invisible onboarding」。

Snake 的經典設計本身就證明，透過直接、立即的 cause-and-effect 可以讓玩家在幾秒內理解核心規則。

---

# 6. Successful Food Flow

```text
PLAYER MOVES
     ↓
HEAD REACHES FOOD
     ↓
FOOD COLLECTED
     ↓
+1 SCORE
     ↓
SNAKE GROWS
     ↓
FEEDBACK
 ┌───┼────┐
 ↓   ↓    ↓
FX  Sound Score Popup
     ↓
NEW FOOD
     ↓
DIFFICULTY INCREASE
     ↓
CONTINUE PLAYING
```

---

# 7. Normal Gameplay Loop

玩家會不斷重複：

```text
Observe
 ↓
Predict
 ↓
Turn
 ↓
Move
 ↓
Eat
 ↓
Grow
 ↓
Recalculate Path
 ↓
Move Faster
 ↓
Repeat
```

這才是遊戲真正的核心 loop。

---

# 8. Pause Flow

## Trigger

玩家：

```text
Space
```

或：

```text
Pause Button
```

↓

```text
PLAYING
   ↓
PAUSED
```

---

## Pause Screen

```text
┌─────────────────────────┐
│                         │
│         PAUSED          │
│                         │
│       [ RESUME ]        │
│                         │
│       [ RESTART ]       │
│                         │
│      [ MAIN MENU ]      │
│                         │
└─────────────────────────┘
```

---

# 9. Resume Flow

```text
PAUSED
  ↓
RESUME
  ↓
PLAYING
```

建議 Resume 前：

```text
3
2
1
GO
```

或短暫 countdown。

避免玩家按下 Resume 後 Snake 已經移動造成意外死亡。

---

# 10. Restart From Pause

```text
PAUSED
  ↓
RESTART
  ↓
Confirmation / Immediate Restart
  ↓
READY
  ↓
PLAYING
```

如果沒有必要，不建議增加 confirmation dialog。

因為這是一款短 session arcade game。

---

# 11. Game Over Flow

Collision：

```text
Wall
  OR
Self
```

↓

```text
PLAYING
   ↓
GAME OVER
```

---

# 12. Game Over Screen

```text
┌─────────────────────────┐
│                         │
│       GAME OVER         │
│                         │
│        SCORE            │
│         0018            │
│                         │
│      HIGH SCORE         │
│         0042            │
│                         │
│    [ PLAY AGAIN ]       │
│                         │
│    [ MAIN MENU ]        │
│                         │
└─────────────────────────┘
```

---

# 13. New High Score Flow

如果：

```text
Score > High Score
```

則：

```text
GAME OVER
    ↓
NEW HIGH SCORE
    ↓
Update Local Storage
    ↓
Show Celebration Feedback
```

例如：

```text
★ NEW HIGH SCORE ★
```

---

# 14. Retry Flow

玩家看到：

```text
PLAY AGAIN
```

按下後：

```text
GAME OVER
 ↓
RESET GAME STATE
 ↓
RESET SNAKE
 ↓
RESET SCORE
 ↓
SPAWN FOOD
 ↓
READY
 ↓
PLAYING
```

整個流程應該非常快。

---

# 15. Main Menu From Game Over

```text
GAME OVER
    ↓
MAIN MENU
    ↓
MAIN MENU
```

High Score 保留。

---

# 16. Settings Flow

```text
MAIN MENU
    ↓
SETTINGS
```

---

## Settings

第一版：

```text
Sound
    ON / OFF

Reduced Motion
    ON / OFF
```

---

## Back

```text
SETTINGS
    ↓
MAIN MENU
```

Settings 必須 Persistence。

---

# 17. Mobile User Flow

## Launch

```text
Main Menu
 ↓
PLAY
 ↓
READY
 ↓
PLAYING
```

---

## Input

使用：

```text
Swipe
```

例如：

```text
Swipe Up
    ↓
Direction = UP
```

---

# 18. Mobile Alternative

如果 Swipe UX 測試效果不佳：

使用：

```text
      ↑

  ←       →

      ↓
```

Virtual D-Pad。

---

# 19. Error Flow

如果遊戲初始化失敗：

```text
BOOT
 ↓
ERROR
```

顯示：

```text
Something went wrong.

[ TRY AGAIN ]
```

不要顯示：

```text
TypeError: Cannot read properties...
```

技術錯誤只能出現在 developer console。

---

# 20. Persistence Flow

第一次：

```text
Launch
 ↓
No High Score
 ↓
High Score = 0
```

玩家遊玩：

```text
Score = 15
 ↓
Game Over
 ↓
15 > 0
 ↓
Save High Score
```

下一次：

```text
Launch
 ↓
Load High Score
 ↓
Display 15
```

---

# 21. Full Player Journey

完整玩家體驗：

```text
             LAUNCH
                │
                ▼
          ┌─────────────┐
          │ MAIN MENU   │
          └──────┬──────┘
                 │
                PLAY
                 │
                 ▼
          ┌─────────────┐
          │    READY    │
          │ 3 2 1  GO   │
          └──────┬──────┘
                 │
                 ▼
          ┌─────────────┐
          │   PLAYING   │
          └──────┬──────┘
                 │
          ┌──────┴──────┐
          │             │
       FOOD          COLLISION
          │             │
          ▼             ▼
       GROW         GAME OVER
          │             │
          │       ┌─────┴─────┐
          │       │           │
          │    PLAY AGAIN   MENU
          │       │           │
          │       ▼           ▼
          │     READY       MENU
          │       │
          └───────┘
```

---

# 22. Emotional Journey

這一部分也要納入產品設計。

玩家心理狀態：

```text
Main Menu
    ↓
Curiosity
    ↓
"這怎麼玩？"
    ↓
Discovery
    ↓
"I got it."
    ↓
Control
    ↓
"我吃到第一個了！"
    ↓
Progress
    ↓
"好像變快了。"
    ↓
Challenge
    ↓
"差一點！"
    ↓
Failure
    ↓
"再一次。"
    ↓
Retry
```

真正重要的不是：

> 玩家完成了一局。

而是：

> **玩家死亡後，仍然想再玩一局。**

---

# 23. UX Principles

## Principle 1 — No Unnecessary Friction

玩家想玩：

```text
PLAY
```

就應該很快開始。

---

## Principle 2 — Teach Through Play

不要用長篇 Tutorial。

讓：

```text
Snake
+
Food
+
Movement
```

自己教玩家。

---

## Principle 3 — Immediate Feedback

任何重要事件：

```text
Input
Food
Score
Growth
Collision
Game Over
```

都必須有立即回饋。

Snake 的設計價值很大一部分正來自這種直接且沒有歧義的 feedback loop。

---

## Principle 4 — Fast Retry

Game Over 不應該成為體驗終點。

它應該是：

```text
Failure
 ↓
Learning
 ↓
Retry
```

---

## Principle 5 — Difficulty Follows Skill

玩家越成功：

```text
Snake Longer
+
Space Less
+
Speed Faster
```

因此玩家自然進入更高挑戰。

---

# 24. UX Definition of Done

User Flow 完成的條件：

```text
[ ] 玩家知道如何開始
[ ] 玩家知道如何控制
[ ] 玩家知道 Food 是什麼
[ ] 玩家知道自己為什麼死亡
[ ] 玩家知道自己的 Score
[ ] 玩家知道自己的 High Score
[ ] 玩家可以 Pause
[ ] 玩家可以 Resume
[ ] 玩家可以 Retry
[ ] 玩家可以返回 Menu
[ ] 玩家不需要閱讀長篇說明即可遊玩
[ ] Game Over → Retry 足夠快速
[ ] Desktop 操作正常
[ ] Mobile 操作正常
```

---

# 25. Final Experience Statement

玩家第一次進入遊戲時：

> **5 秒內開始玩。**

第一次吃到 Food：

> **立即理解核心規則。**

第一次死亡：

> **清楚知道自己為什麼輸。**

Game Over：

> **3 秒內可以重新開始。**

第二局：

> **玩家開始挑戰自己的 High Score。**

這就是本產品最核心的 UX。
