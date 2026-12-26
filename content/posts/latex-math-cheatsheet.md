---
title: LaTeX 常用数学公式速查手册
date: 2026-12-26
category: LaTeX
tags: [LaTeX, KaTeX, 数学公式, 排版]
summary: 涵盖行内公式、分数、微积分、矩阵、多行对齐方程的 LaTeX 常用语法与实时渲染示例。
---

## 行内公式与独立公式

在「Linuxbo学习空间」中，已内置本地 **KaTeX** 渲染引擎（无需联网也能秒开渲染）：

- **行内公式**：用单个 `$` 包裹，例如欧拉恒等式 $e^{i\pi} + 1 = 0$，或质能方程 $E = mc^2$。
- **独立公式**：用双 `$$` 包裹并单独成段，居中展示。

## 常用语法对照与渲染效果

### 1. 分数、根号与上下标

```latex
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
```

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

### 2. 求和、积分与极限

```latex
\int_{-\infty}^{+\infty} e^{-x^2}\,dx = \sqrt{\pi}, \qquad \sum_{n=1}^{\infty} \frac{1}{n^2} = \frac{\pi^2}{6}
```

$$
\int_{-\infty}^{+\infty} e^{-x^2}\,dx = \sqrt{\pi}, \qquad \sum_{n=1}^{\infty} \frac{1}{n^2} = \frac{\pi^2}{6}
$$

### 3. 概率与贝叶斯定理

```latex
P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}
```

$$
P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}
$$

### 4. 矩阵与分段函数

```latex
A = \begin{pmatrix}
a_{11} & a_{12} \\
a_{21} & a_{22}
\end{pmatrix}, \qquad
f(x) = \begin{cases}
x^2, & x \ge 0 \\
-x, & x < 0
\end{cases}
```

$$
A = \begin{pmatrix}
a_{11} & a_{12} \\
a_{21} & a_{22}
\end{pmatrix}, \qquad
f(x) = \begin{cases}
x^2, & x \ge 0 \\
-x, & x < 0
\end{cases}
$$

### 5. 多行对齐公式（`aligned`）

```latex
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0} \\
\nabla \cdot \mathbf{B} &= 0
\end{aligned}
```

$$
\begin{aligned}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\varepsilon_0} \\
\nabla \cdot \mathbf{B} &= 0
\end{aligned}
$$

> 提示：在 LaTeX 中，`\,` 可以微调公式间距，`\qquad` 用于增加较大水平空白，让公式排版更舒展美观。
