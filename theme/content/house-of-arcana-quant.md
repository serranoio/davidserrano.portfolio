<!--
  The Quant tab on /house-of-arcana renders this file under the research-loop map.

  Write in plain Markdown: paragraphs, ## headings, *emphasis*, lists, [links](https://example.com)
  and ![images](/path-in-docs-public.png) all work. Images go in docs/public/ and are referenced
  from the site root. This comment is not shown on the page.
-->

## The Loop is 100% ran by agents!

`hypothesis-research` skill automates finding hypothesis\
`agent-live-operator` skill deploys them and handles deployment lifecycle\
`agent-ingestion-operator` skill handles Kalshi websocket ingestion

I am not there yet, but the goal is to make this 100% autonomous. Still, I don't run the product. I have the agents go thru every workflow. With real money at stake, I have to trust every part of the system before I make this 100% autonomous.
The UI is just for humans like you and I to be aligned. The agents use the CLI. Seriously tho, I started using the UI as a verification method against every scenario when forecasts were made. It is much easier than reading tests.

There is an eval loop written for `hypothesis-research`:
* It proposes new architecture: like forecasting methods, forecast scoring
* It finds and discovers new hypothesis, and loops over the same strategy in order to optimize speed

Eventually when the eval loop goes thru enough iterations, i'll gain enough confidence to start handing off verification to an agent.