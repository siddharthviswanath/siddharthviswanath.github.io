---
layout: section
permalink: /cv/
title: CV
heading: Curriculum vitae
description: Education, experience, and skills of Siddharth Viswanath.
nav: true
nav_order: 5
action:
  label: Download resume (PDF)
  url: /assets/pdf/Siddharth_Viswanath_Resume.pdf
---

<h2>Education</h2>
{% include entries.liquid items=site.data.cv.education %}

<h2>Experience</h2>
{% include entries.liquid items=site.data.cv.experience %}

<h2>Skills</h2>
{% include entries.liquid items=site.data.cv.skills %}
