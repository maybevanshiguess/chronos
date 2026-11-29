"""3 pre-made realistic meetings for the Chronos demo."""
SAMPLES = [
    {
        "title": "Q4 Aurora Product Launch — Kickoff",
        "participants": ["Sarah Chen", "Marcus Rivera", "Priya Desai", "David Kim", "James Whitaker"],
        "summary": "The team kicked off the Q4 Aurora launch, moved the release to November 15, approved a $60,000 marketing budget, and agreed to cut bulk editing from v1. Sarah owns the press release (Oct 20), Marcus owns the release build (Nov 5), David owns campaign assets (Nov 1), and James owns the support FAQ (Nov 10).",
        "transcript": """Sarah Chen: Good morning everyone, thanks for joining the Q4 Aurora product launch kickoff. We have Marcus Rivera from engineering, Priya Desai on design, David Kim from marketing, and James Whitaker from support. The goal today is to align on launch timing, scope, and ownership before we commit to the board.

Marcus Rivera: From engineering's side, we're on track for a code-complete build by November 10, but QA needs two weeks after that, so a November 15 launch date is realistic. Anything earlier puts us at risk of shipping bugs.

Sarah Chen: That works with the marketing calendar. I'd like us to formally decide: we decided to move the Aurora launch date to November 15. David, does that give you enough time for the campaign?

David Kim: November 15 is tight but doable if we lock creative by October 25. The marketing budget of $60,000 was approved by finance last week, so we're good to spend on paid search and launch-day events.

Priya Desai: On scope, we had planned bulk CSV editing for v1, but the design isn't validated yet. I propose we cut it and ship it in v1.1.

James Whitaker: Support agrees — bulk edit generates the most tickets when it's half-baked.

Sarah Chen: Hearing no objections, we agreed to drop the bulk-edit feature from v1 and move it to v1.1. Let's record that decision.

Marcus Rivera: Action item: I'll finalize the release build by November 5 and own the rollback plan.

Sarah Chen: Action item: Sarah Chen to draft the press release by October 20, owner Sarah Chen, due October 20.

David Kim: Action item: David Kim to deliver all campaign assets by November 1, owner David Kim, due November 1.

James Whitaker: Action item: James Whitaker to prepare the support FAQ and run a team readiness drill before November 10, owner James Whitaker, due November 10.

Sarah Chen: Great. Let's reconvene October 29 for a pre-launch review. Meeting adjourned.""",
        "topics": [
            {"name": "Aurora launch", "mention_count": 4},
            {"name": "launch date", "mention_count": 3},
            {"name": "marketing budget", "mention_count": 2},
            {"name": "bulk edit", "mention_count": 3},
            {"name": "press release", "mention_count": 2},
            {"name": "campaign assets", "mention_count": 1},
            {"name": "support FAQ", "mention_count": 1},
        ],
        "decisions": [
            {
                "text": "Move the Aurora launch date to November 15, 2026.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Marcus proposed a November 15 launch date to allow two weeks of QA after code complete on November 10.", "actor": "Marcus Rivera", "timestamp": "2026-09-28T10:05:00Z"},
                    {"stage": "agreed", "text": "Sarah confirmed the date works with the marketing calendar; the team agreed to move the Aurora launch date to November 15.", "actor": "Sarah Chen", "timestamp": "2026-09-28T10:12:00Z"},
                    {"stage": "implemented", "text": "Launch executed on November 15 as planned.", "actor": "David Kim", "timestamp": "2026-11-15T09:00:00Z"},
                ],
            },
            {
                "text": "Drop bulk CSV editing from v1; move it to v1.1.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Priya proposed cutting bulk CSV editing from v1 since the design is unvalidated.", "actor": "Priya Desai", "timestamp": "2026-09-28T10:20:00Z"},
                    {"stage": "agreed", "text": "James and Sarah concurred; the team agreed to drop bulk edit from v1 and schedule it for v1.1.", "actor": "Sarah Chen", "timestamp": "2026-09-28T10:25:00Z"},
                ],
            },
            {
                "text": "Approve $60,000 marketing budget for paid search and launch-day events.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "David requested confirmation of the $60,000 marketing budget for the November launch.", "actor": "David Kim", "timestamp": "2026-09-25T14:00:00Z"},
                    {"stage": "agreed", "text": "Finance approved the $60,000 marketing budget; confirmed in kickoff.", "actor": "David Kim", "timestamp": "2026-09-26T09:30:00Z"},
                ],
            },
        ],
        "action_items": [
            {"text": "Finalize the release build by November 5 and own the rollback plan.", "owner": "Marcus Rivera", "due_date": "November 5", "status": "pending"},
            {"text": "Draft the press release by October 20.", "owner": "Sarah Chen", "due_date": "October 20", "status": "pending"},
            {"text": "Deliver all campaign assets by November 1.", "owner": "David Kim", "due_date": "November 1", "status": "pending"},
            {"text": "Prepare the support FAQ and run a team readiness drill before November 10.", "owner": "James Whitaker", "due_date": "November 10", "status": "pending"},
        ],
    },
        {
        "title": "Q3 Board of Directors Review",
        "participants": ["Elena Vasquez", "Robert Thatcher", "Naomi Okonkwo", "Samuel Pierce"],
        "summary": "The board reviewed Q3 results: $9.4M revenue (6% below plan) and $4.2M opex. It approved the Q3 budget, rejected APAC expansion, and approved hiring a VP of Sales. Robert to reforecast Q4 by October 10, Naomi to present a revised APAC analysis in December, and Samuel to start the VP Sales search by October 6.",
        "transcript": """Elena Vasquez: Welcome to the Q3 board review. Robert, can you walk us through the numbers?

Robert Thatcher: Q3 revenue came in at $9.4M, 6% below plan. Opex was $4.2M. We propose approving the Q3 budget as-is and reforecasting Q4.

Naomi Okonkwo: Operations-wise, the APAC expansion is not ready — infrastructure and hiring are behind. I recommend we reject APAC expansion for now and revisit in Q2.

Samuel Pierce: The board hears that. Motion: we approved the Q3 budget of $4.2M. Motion carried.

Elena Vasquez: Second motion on APAC: we rejected the APAC expansion; Naomi will bring a revised market-entry analysis to the next board meeting.

Robert Thatcher: We also need a VP of Sales urgently — Q3 missed targets partly due to no sales leadership.

Samuel Pierce: Approved — we approved hiring a VP Sales. I'll initiate the search with the recruiting firm this week.

Elena Vasquez: Action items: Robert Thatcher to reforecast Q4 by October 10. Naomi Okonkwo to present the revised APAC analysis at the December board meeting. Samuel Pierce to kick off the VP Sales search by October 6.

Samuel Pierce: Meeting adjourned.""",
        "topics": [
            {"name": "Q3 budget", "mention_count": 3},
            {"name": "APAC expansion", "mention_count": 3},
            {"name": "VP Sales", "mention_count": 2},
            {"name": "revenue forecast", "mention_count": 2},
            {"name": "board meeting", "mention_count": 2},
        ],
        "decisions": [
            {
                "text": "Approve the Q3 budget of $4.2M.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Robert proposed approving the Q3 budget of $4.2M as-is and reforecasting Q4.", "actor": "Robert Thatcher", "timestamp": "2026-09-01T09:10:00Z"},
                    {"stage": "agreed", "text": "Samuel put it to a vote; the board approved the Q3 budget of $4.2M. Motion carried.", "actor": "Samuel Pierce", "timestamp": "2026-09-01T10:00:00Z"},
                ],
            },
            {
                "text": "Reject APAC expansion; revisit with a revised market-entry analysis at the next board meeting.",
                "stage": "rejected",
                "evolution": [
                    {"stage": "proposed", "text": "Naomi recommended rejecting APAC expansion for now because infrastructure and hiring are behind.", "actor": "Naomi Okonkwo", "timestamp": "2026-09-01T09:45:00Z"},
                    {"stage": "rejected", "text": "The board rejected APAC expansion; Naomi will bring a revised analysis to the December board meeting.", "actor": "Samuel Pierce", "timestamp": "2026-09-01T10:05:00Z"},
                ],
            },
            {
                "text": "Approve hiring a VP of Sales.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Robert noted Q3 missed targets partly due to no sales leadership; an urgent VP Sales hire is needed.", "actor": "Robert Thatcher", "timestamp": "2026-09-03T11:00:00Z"},
                    {"stage": "agreed", "text": "Samuel approved hiring a VP Sales and will initiate the search with the recruiting firm this week.", "actor": "Samuel Pierce", "timestamp": "2026-09-04T10:00:00Z"},
                ],
            },
        ],
        "action_items": [
            {"text": "Reforecast Q4 by October 10.", "owner": "Robert Thatcher", "due_date": "October 10", "status": "pending"},
            {"text": "Present the revised APAC analysis at the December board meeting.", "owner": "Naomi Okonkwo", "due_date": "December board meeting", "status": "pending"},
            {"text": "Kick off the VP Sales search with the recruiting firm by October 6.", "owner": "Samuel Pierce", "due_date": "October 6", "status": "pending"},
        ],
    },
        {
        "title": "Sprint 12 Retrospective",
        "participants": ["Alex Morgan", "Taylor Brooks", "Jordan Lee", "Casey Ruiz"],
        "summary": "The team ran the Sprint 12 retrospective and decided to switch to two-week sprints, set a WIP limit of three items, and add an 80% automated test coverage gate on CI. Alex to update Jira and the sprint calendar by Oct 6, Taylor to spike CI changes by Oct 8, Jordan to draft the coverage report by Oct 7.",
        "transcript": """Alex Morgan: Welcome to the Sprint 12 retrospective. Taylor, Jordan, Casey — what went well and what should change?

Taylor Brooks: We shipped the checkout redesign on time, but the last three sprints we carried over at least two stories each time. We need to change how we plan.

Jordan Lee: QA was bottlenecked because everything arrived on the last day. I'd like us to switch to two-week sprints so testing isn't compressed.

Casey Ruiz: I agree. We also need a WIP limit — three items max in progress — so we stop starting and start finishing.

Alex Morgan: Decided: we switch to two-week sprints starting Sprint 13. Decided: WIP limit of three items in progress effective immediately.

Taylor Brooks: And we should add an automated test coverage gate — no merge below 80% coverage.

Jordan Lee: Seconded. Decided: implement an 80% automated test coverage gate on the CI pipeline.

Alex Morgan: Action items: Alex Morgan to update the Jira board and sprint calendar by October 6, owner Alex Morgan, due October 6. Taylor Brooks to spike the CI pipeline changes by October 8, owner Taylor Brooks, due October 8. Jordan Lee to draft the test coverage report by October 7, owner Jordan Lee, due October 7.

Alex Morgan: Next retrospective in two weeks. Adjourned.""",
        "topics": [
            {"name": "sprint planning", "mention_count": 3},
            {"name": "WIP limit", "mention_count": 2},
            {"name": "test coverage", "mention_count": 2},
            {"name": "CI pipeline", "mention_count": 2},
            {"name": "Jira board", "mention_count": 1},
            {"name": "two-week sprints", "mention_count": 2},
        ],
        "decisions": [
            {
                "text": "Switch to two-week sprints starting Sprint 13.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Jordan proposed switching to two-week sprints so QA testing is not compressed.", "actor": "Jordan Lee", "timestamp": "2026-09-28T14:10:00Z"},
                    {"stage": "agreed", "text": "Alex confirmed; the team decided to switch to two-week sprints starting Sprint 13.", "actor": "Alex Morgan", "timestamp": "2026-09-28T14:20:00Z"},
                ],
            },
            {
                "text": "WIP limit of three items in progress.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Casey proposed a WIP limit of three items max in progress so the team stops starting and starts finishing.", "actor": "Casey Ruiz", "timestamp": "2026-09-28T14:25:00Z"},
                    {"stage": "agreed", "text": "The team agreed to a WIP limit of three items in progress effective immediately.", "actor": "Alex Morgan", "timestamp": "2026-09-28T14:28:00Z"},
                ],
            },
            {
                "text": "Implement an 80% automated test coverage gate on the CI pipeline.",
                "stage": "agreed",
                "evolution": [
                    {"stage": "proposed", "text": "Taylor proposed adding an automated test coverage gate with no merge below 80% coverage.", "actor": "Taylor Brooks", "timestamp": "2026-10-01T09:00:00Z"},
                    {"stage": "agreed", "text": "Jordan seconded; the team decided to implement an 80% automated test coverage gate on CI.", "actor": "Jordan Lee", "timestamp": "2026-10-01T09:15:00Z"},
                ],
            },
        ],
        "action_items": [
            {"text": "Update the Jira board and sprint calendar by October 6.", "owner": "Alex Morgan", "due_date": "October 6", "status": "pending"},
            {"text": "Spike the CI pipeline changes by October 8.", "owner": "Taylor Brooks", "due_date": "October 8", "status": "pending"},
            {"text": "Draft the test coverage report by October 7.", "owner": "Jordan Lee", "due_date": "October 7", "status": "pending"},
        ],
    },
]