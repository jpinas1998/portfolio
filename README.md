# Backend WOD

### My career, except you have to walk through it.

**Backend WOD** is the interactive portfolio of [Joaquín Pina Socorro](https://www.linkedin.com/in/jpinas1998-software-engineer/), a development team lead and backend engineer specialized in Python.

Instead of asking you to inspect another PDF full of progress bars claiming someone is “92% proficient in PostgreSQL”, this portfolio turns my professional history into a small pixel-art game set inside a CrossFit box. Each world is a chapter of my career, from Havana to today. Each stop is a real project, technical challenge or regrettably character-building production experience.

**[Play it](https://portfolio-jpinas.vercel.app)** · **[Or just read the CV](https://portfolio-jpinas.vercel.app/cv)**

No cover letter was harmed during development. Several weekends were.

## What is this, exactly?

You control a tiny, disproportionately athletic version of me and run a two-minute circuit through six worlds and twenty stops: backend engineering, team leadership, cloud infrastructure, data platforms, product modernization, teaching and public-impact software.

Every stop has a movement of its own, and no two are the same: double-unders, snatches, handstand walks, a very small program, a team against a machine, or one legacy Monolith that takes a ball to the face until it becomes microservices. This is still less exhausting than explaining microservices to a committee. Somebody shows you how it is done, the clock waits until you start, and each repetition uncovers a few more words about the project while getting rid of one of the bugs that are coming for you. Finish it and you get the whole story: what I built, what came out of it and with which technologies.

Those technologies are plates, and they end up on your bar. The clock does not count while you read. I am not a monster.

The last stop is, though: a Monolith twice the size of the others, with four rounds that ask for everything you have learnt. Bring it down, take home a picture of your result and, next time, race against the ghost of your best time.

In a hurry? **[The quick version](https://portfolio-jpinas.vercel.app/play/quick)** has four highlights, from Havana to today, and takes thirty seconds.

The experience covers work such as:

- Leading product development from field requirements to production.
- Building APIs, RBAC systems and data-heavy platforms with Python and Django REST Framework.
- Designing reporting, document-processing and automation systems on AWS and GCP.
- Modernizing legacy products without performing the traditional ritual of rewriting everything and discovering six months later why the old code looked like that.
- Shipping software used in logistics, energy, carbon management, healthcare and public services.

## How to play

| | Keys |
| --- | --- |
| Move | **←** **→** or **A** **D** |
| Jump | **Space**, **↑** or **W** |
| Exercise | The keys on the screen: **E** or **Enter**, and the arrows |
| Go on after reading | **→** |
| Pause, with the map | **Esc** or **P** |
| Mute | **M** |

On touch devices there are on-screen controls. Any workout can be skipped after a few seconds, as in any decent box: the way opens and the scoreboard remembers it. Reach the end alive. Emotionally is optional.

There are hidden rewards, unlockable characters and a terminal, because apparently finishing a portfolio was not enough scope for one project.

## Why a game?

A CV tells you where someone worked. It rarely shows how they think, what they care about or whether they will spend an unreasonable amount of time polishing a tiny interaction nobody explicitly requested.

This project is meant to do all three.

The CrossFit theme is not a random skin pasted over a résumé. It mirrors how I approach engineering: break a large problem into movements, keep the fundamentals solid, measure the result and finish the work even when the last 10% has begun feeding on your soul.

## Behind the pixels

The portfolio is built with **React, TypeScript and Vite**. The game engine, the pixel art and the music are written from scratch: there is not a single sprite or audio file in the repository. The songs are played live by a small synthesizer, one for each place.

The CV is plain HTML, works without JavaScript and prints on four pages. The whole thing, game and soundtrack included, weighs less than one photo of me doing burpees.

```sh
npm install
npm run dev          # http://localhost:5173
npm test
npm run test:e2e     # needs: npx playwright install chromium
npm run preview      # as in production, on http://localhost:4173
```

A new job or project is one file: see [Adding a chapter](docs/adding-a-chapter.md). How it all fits together is in [Architecture](docs/architecture.md).

There is no backend. I build those for a living, so for once I allowed myself not to provision a database just to display my own name.

## The person outside the sprite

I am a development team lead and backend software engineer with more than five years of experience building and modernizing production systems. My main territory is Python, Django REST Framework, PostgreSQL, MongoDB, ClickHouse, AWS, GCP, Docker and CI/CD — plus the less marketable skill of remaining calm while a deployment develops free will.

If the portfolio did its job, you now know more about my work than a conventional résumé would tell you. If it did not, at least you made a pixel engineer do burpees.

[LinkedIn](https://www.linkedin.com/in/jpinas1998-software-engineer/) · [Email](mailto:jpinas1998@gmail.com) · [GitHub](https://github.com/jpinas1998)
