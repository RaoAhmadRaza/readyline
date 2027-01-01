# 18. Choose practice

**Job:** get the learner into the right set of questions in one or two taps.

**URL:** `/exams/[exam]/practice` · **Who:** Minahil
**Arrives from:** the menu, today's list on home (30), the guide's "Practise" button (with the section already chosen), a result's next step.
**Goes to:** the practice question (19), or reviews (21).

## Layout, top to bottom

1. **Title:** "What do you want to practise?"
2. **Continue card**, only if a set is unfinished: "Setup · question 7 of 20" with "Continue" and a text button "Start a new one".
3. **Reviews row**, only if reviews are due: "6 reviews due today. About 9 minutes." with "Start reviews". Reviews come before new questions.
4. **Pick a section.** One row for each exam section, highest marks at risk first:
   - name, share of the exam ("11% of the exam"), strength bar with a line at 60%, percentage, and the word "Weak" when under 60%;
   - questions not seen yet: "9 new of 22";
   - opens to show the section's topics, so one topic can be chosen;
   - the first row is "All sections, mixed like the exam".
5. **How many?** 10, 20 or 30. Default 10. A size larger than the questions available can't be chosen and says why: "Only 9 new questions left. The rest will be ones you've seen."
6. **How?** Two choices: "Practice: see why after each answer" (default) and "Exam style: see everything at the end".
7. **Start button** (mint) that repeats the choice: "Start 10 Setup questions". It sticks to the bottom on phones.

On desktop, sections are on the left (about 60%) and size, mode and start are in a card on the right that stays in view.

## Sample data

Sections after mock 1, in this order: Application development 81%, Data management 71%, Setup 57% (weak), Working with a B2C site 86%. Marks at risk: about 6, 4, 3 and 1.

## States

| State | What shows |
|---|---|
| No answers yet | Bars are empty with "Not measured yet"; order follows exam weight |
| Few answers in a section | "Early estimate" beside the percentage |
| Free account | "4 of 10 free questions left today" and a line "All practice questions come with full access" linking to pricing. The start button still works |
| Free limit reached | "That's your 10 for today. Reviews and the guide are still open." with buttons to both. Without a review due: "The guide is still open." and only that button |
| Whole section seen | "You've seen all 22. Practise them again, or clear your mistakes." |
| Offline | Unfinished sets still open; new ones say "Connect to start a new set." |

## Behaviour

- Choices are remembered for the next visit on this device.
- `?section=setup` and `?topic=…` choose the row on arrival.
- Changing a choice updates the start button's words at once.

## Images to make

Desktop with Setup chosen; phone; a states sheet (free account, limit reached, no answers yet, continue card, whole section seen).

## Not in this round

"Fix my weak sections" (one-button set), difficulty levels and custom sets.
