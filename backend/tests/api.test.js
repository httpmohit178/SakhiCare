const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createExpressApp } = require("../index");

async function startTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sakhicare-mern-test-"));
  const dbPath = path.join(tmpDir, "db.json");
  const { server, io } = await createExpressApp({ dbPath, useJsonFallback: true });
  server.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    cleanup: async () => {
      await new Promise((resolve) => io.close(() => resolve()));
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  };
}

async function registerUser(baseUrl, { name, email, password, role = "member", gender = "women" }) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, role, gender })
  });
  return { status: res.status, data: await res.json() };
}

test("GET /api/bootstrap returns seeded circles, clinics, stories, guides, and games", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/bootstrap`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.circles) && data.circles.length >= 5);
    assert.ok(Array.isArray(data.clinics) && data.clinics.length >= 4);
    assert.ok(Array.isArray(data.stories) && data.stories.length >= 3);
    assert.ok(Array.isArray(data.polls) && data.polls.length >= 2);
    assert.ok(Array.isArray(data.cyclePhases) && data.cyclePhases.length === 4);
    assert.ok(Array.isArray(data.journalEntries) && data.journalEntries.length >= 3);
    assert.ok(Array.isArray(data.ancMilestones) && data.ancMilestones.length >= 6);
    assert.ok(data.screeningChecklists?.women?.length >= 4 && data.screeningChecklists?.men?.length >= 4);
    assert.ok(Array.isArray(data.communityLeaderboard) && data.communityLeaderboard.length >= 4);
    assert.ok(Array.isArray(data.games.mythQuiz) && data.games.mythQuiz.length >= 6);
    assert.ok(Array.isArray(data.games.spinChallenges) && data.games.spinChallenges.length >= 6);
    assert.ok(data.guides.menstrual && data.guides.maternal && data.guides.mens && data.guides.shared && data.guides.nutrition);
  } finally {
    await ctx.cleanup();
  }
});

test("Auth registration, login, /api/auth/me, and demo accounts work", async () => {
  const ctx = await startTestServer();
  try {
    const missingGender = await fetch(`${ctx.baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "NoGender", email: "ng@example.com", password: "Password123" })
    });
    assert.equal(missingGender.status, 400);

    const reg = await registerUser(ctx.baseUrl, {
      name: "Rohan",
      email: "rohan@example.com",
      password: "Password123",
      role: "member",
      gender: "men"
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.role, "member");
    assert.equal(reg.data.user.gender, "men");

    const meRes = await fetch(`${ctx.baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${reg.data.token}` }
    });
    assert.equal(meRes.status, 200);
    const me = await meRes.json();
    assert.equal(me.user.email, "rohan@example.com");
    assert.equal(me.user.gender, "men");

    const demoLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "kavita@sakhicare.org", password: "SakhiDemo@123", gender: "women" })
    });
    assert.equal(demoLogin.status, 200);
    const demoData = await demoLogin.json();
    assert.equal(demoData.user.role, "facilitator");
    assert.equal(demoData.user.gender, "women");

    const menDemoLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "arjun@sakhicare.org", password: "SakhiDemo@123", gender: "men" })
    });
    assert.equal(menDemoLogin.status, 200);
    const menDemoData = await menDemoLogin.json();
    assert.equal(menDemoData.user.role, "member");
    assert.equal(menDemoData.user.gender, "men");
  } finally {
    await ctx.cleanup();
  }
});

test("POST /api/ai-explain enforces non-diagnosis boundary and emergency referral", async () => {
  const ctx = await startTestServer();
  try {
    const eduRes = await fetch(`${ctx.baseUrl}/api/ai-explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "भोजन में आयरन कैसे बढ़ाएं?", language: "hi" })
    });
    const edu = await eduRes.json();
    assert.equal(eduRes.status, 200);
    assert.equal(edu.mode, "educational");
    assert.equal(edu.safetyTriggered, false);
    assert.equal(edu.language, "hi");

    const menRes = await fetch(`${ctx.baseUrl}/api/ai-explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "How can men protect heart health and blood pressure?", language: "en" })
    });
    const men = await menRes.json();
    assert.equal(men.mode, "educational");
    assert.equal(men.topic, "mens_health");

    const diagRes = await fetch(`${ctx.baseUrl}/api/ai-explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "Which medicine should I take to cure my infection?", language: "en" })
    });
    const diag = await diagRes.json();
    assert.equal(diag.mode, "boundary_redirect");
    assert.equal(diag.safetyTriggered, true);
    assert.equal(diag.recommendClinic, true);
    assert.equal(diag.recommendFacilitator, true);

    const emerRes = await fetch(`${ctx.baseUrl}/api/ai-explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "I have heavy bleeding and blurred vision in pregnancy", language: "en" })
    });
    const emer = await emerRes.json();
    assert.equal(emer.mode, "emergency_referral");
    assert.equal(emer.safetyTriggered, true);
  } finally {
    await ctx.cleanup();
  }
});

test("Protected circle join, post create/delete, reaction, and reply require auth", async () => {
  const ctx = await startTestServer();
  try {
    const unauthPost = await fetch(`${ctx.baseUrl}/api/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ circleId: "circle-nutrition", title: "Hi", body: "Body" })
    });
    assert.equal(unauthPost.status, 401);

    const reg = await registerUser(ctx.baseUrl, {
      name: "Meera Member",
      email: "meera@example.com",
      password: "Password123"
    });
    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${reg.data.token}`
    };

    const toggleRes = await fetch(`${ctx.baseUrl}/api/circles/circle-nutrition/toggle`, {
      method: "POST",
      headers: authHeaders
    });
    const toggled = await toggleRes.json();
    assert.equal(toggleRes.status, 200);
    assert.equal(toggled.circle.joined, true);

    const postRes = await fetch(`${ctx.baseUrl}/api/posts`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        circleId: "circle-nutrition",
        title: "Ragi laddoo recipe",
        body: "Kids and moms loved this healthy snack.",
        isAnonymous: true
      })
    });
    assert.equal(postRes.status, 201);
    const created = await postRes.json();
    assert.ok(created.post.author.includes("Anonymous"));

    const reactRes = await fetch(`${ctx.baseUrl}/api/posts/${created.post.postId}/react`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ type: "helpful" })
    });
    const reacted = await reactRes.json();
    assert.equal(reacted.post.reactions.helpful, 1);

    const replyRes = await fetch(`${ctx.baseUrl}/api/posts/${created.post.postId}/reply`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ text: "Thank you for sharing!" })
    });
    const replied = await replyRes.json();
    assert.equal(replied.post.replies.length, 1);

    const delRes = await fetch(`${ctx.baseUrl}/api/posts/${created.post.postId}`, {
      method: "DELETE",
      headers: authHeaders
    });
    assert.equal(delRes.status, 200);
  } finally {
    await ctx.cleanup();
  }
});

test("Private facilitator Q&A enforces facilitator RBAC on queue & answering", async () => {
  const ctx = await startTestServer();
  try {
    const subRes = await fetch(`${ctx.baseUrl}/api/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        alias: "Rose-11",
        category: "Menstrual Health",
        question: "How often should I change a pad at school?",
        language: "en",
        allowAnonymizedSharing: true
      })
    });
    assert.equal(subRes.status, 201);
    const sub = await subRes.json();
    assert.ok(sub.question.trackingCode.startsWith("SKH-"));

    // Member cannot answer
    const memberReg = await registerUser(ctx.baseUrl, {
      name: "Normal Member",
      email: "norm@example.com",
      password: "Password123",
      role: "member"
    });
    const forbiddenAns = await fetch(`${ctx.baseUrl}/api/questions/${sub.question.questionId}/answer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${memberReg.data.token}`
      },
      body: JSON.stringify({ answer: "Should fail" })
    });
    assert.equal(forbiddenAns.status, 403);

    // Facilitator can view queue and answer
    const facLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "kavita@sakhicare.org", password: "SakhiDemo@123" })
    });
    const fac = await facLogin.json();

    const ansRes = await fetch(`${ctx.baseUrl}/api/questions/${sub.question.questionId}/answer`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${fac.token}`
      },
      body: JSON.stringify({ answer: "Change every 4 to 6 hours, or sooner if flow is heavy." })
    });
    assert.equal(ansRes.status, 200);
    const ans = await ansRes.json();
    assert.equal(ans.question.status, "answered");

    const lookupRes = await fetch(`${ctx.baseUrl}/api/questions?code=${sub.question.trackingCode}`);
    const lookup = await lookupRes.json();
    assert.equal(lookup.question.answer, "Change every 4 to 6 hours, or sooner if flow is heavy.");
  } finally {
    await ctx.cleanup();
  }
});

test("Game scoring awards points and badges, and Story Pod applause persists", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/games/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game: "myth", score: 7, pointsEarned: 70 })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.scoreState.badges.includes("Myth Buster"));

    const spinRes = await fetch(`${ctx.baseUrl}/api/games/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game: "spin", pointsEarned: 25 })
    });
    const spinData = await spinRes.json();
    assert.ok(spinData.scoreState.badges.includes("Wellness Explorer"));

    const storyRes = await fetch(`${ctx.baseUrl}/api/stories/story-1/applaud`, { method: "POST" });
    assert.equal(storyRes.status, 200);
    const storyData = await storyRes.json();
    assert.equal(storyData.story.applauseCount, 43);

    const pollRes = await fetch(`${ctx.baseUrl}/api/polls/poll-1/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId: "opt-1a" })
    });
    assert.equal(pollRes.status, 200);
    const pollData = await pollRes.json();
    assert.equal(pollData.poll.options[0].votes, 29);

    const journalRes = await fetch(`${ctx.baseUrl}/api/journal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mood: "Calm", energy: 5, note: "Feeling strong!" })
    });
    assert.equal(journalRes.status, 201);
    const journalData = await journalRes.json();
    assert.ok(journalData.scoreState.badges.includes("Daily Tracker"));

    const aptRes = await fetch(`${ctx.baseUrl}/api/appointments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clinicId: "clinic-1",
        clinicName: "Janani Primary Health Centre (PHC)",
        patientAlias: "Arjun",
        gender: "men",
        visitType: "BP & Sugar Screening",
        preferredDate: "2026-12-06",
        timeSlot: "9:00 AM – 11:00 AM"
      })
    });
    assert.equal(aptRes.status, 201);
    const aptData = await aptRes.json();
    assert.ok(aptData.appointment.bookingCode.startsWith("APT-"));
    assert.equal(aptData.appointment.gender, "men");
  } finally {
    await ctx.cleanup();
  }
});

test("Built React client serves HTML cleanly from Express", async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
    const html = await res.text();
    assert.ok(html.includes("<div id=\"root\"></div>"));
  } finally {
    await ctx.cleanup();
  }
});

test("Admin RBAC, Analytics API, and /api/docs endpoint work securely", async () => {
  const ctx = await startTestServer();
  try {
    const analyticsRes = await fetch(`${ctx.baseUrl}/api/analytics`);
    assert.equal(analyticsRes.status, 200);
    const analytics = await analyticsRes.json();
    assert.ok(analytics.totals.users >= 3);
    assert.ok(Array.isArray(analytics.weeklyActivity) && analytics.weeklyActivity.length === 7);

    const docsRes = await fetch(`${ctx.baseUrl}/api/docs`);
    assert.equal(docsRes.status, 200);
    const docs = await docsRes.json();
    assert.ok(docs.roles.includes("admin"));

    // Member cannot create clinic (403)
    const memberLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "priya@sakhicare.org", password: "SakhiDemo@123", gender: "women" })
    });
    const member = await memberLogin.json();
    const blockedClinic = await fetch(`${ctx.baseUrl}/api/clinics`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${member.token}` },
      body: JSON.stringify({ name: "Unauthorized Clinic" })
    });
    assert.equal(blockedClinic.status, 403);

    // Admin can create clinic and launch live poll
    const adminLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@sakhicare.org", password: "SakhiDemo@123", gender: "women" })
    });
    const admin = await adminLogin.json();
    assert.equal(admin.user.role, "admin");

    const clinicRes = await fetch(`${ctx.baseUrl}/api/clinics`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({ name: "Seva Community Clinic", district: "North Block", freeCare: true })
    });
    assert.equal(clinicRes.status, 201);

    const pollRes = await fetch(`${ctx.baseUrl}/api/polls`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${admin.token}` },
      body: JSON.stringify({ question: "Best time for live doctor Q&A?", options: ["Morning", "Evening"] })
    });
    assert.equal(pollRes.status, 201);
  } finally {
    await ctx.cleanup();
  }
});

test("Arogya AI status and strict Women/Men/Community chat gating + 1-on-1 two-user DM work", async () => {
  const ctx = await startTestServer();
  try {
    const aiStatusRes = await fetch(`${ctx.baseUrl}/api/ai-status`);
    assert.equal(aiStatusRes.status, 200);
    const aiStatus = await aiStatusRes.json();
    assert.equal(aiStatus.aiName, "Arogya AI");
    assert.equal(aiStatus.provider, "Groq");
    assert.equal(aiStatus.defaultModel, "openai/gpt-oss-20b");
    assert.ok(aiStatus.supportedModels.length >= 2);

    const invalidLocation = await fetch(`${ctx.baseUrl}/api/nearby-clinics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: 500, lon: 12, radiusKm: 5 })
    });
    assert.equal(invalidLocation.status, 400);

    const aiRes = await fetch(`${ctx.baseUrl}/api/ai-explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "Why does lemon help iron absorption?", language: "en" })
    });
    const aiData = await aiRes.json();
    assert.equal(aiData.aiName, "Arogya AI");

    // Sign in as Priya (Women) and Arjun (Men)
    const priyaLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "priya@sakhicare.org", password: "SakhiDemo@123", gender: "women" })
    }).then((r) => r.json());

    const arjunLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "arjun@sakhicare.org", password: "SakhiDemo@123", gender: "men" })
    }).then((r) => r.json());

    const wrongTrackLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "priya@sakhicare.org", password: "SakhiDemo@123", gender: "men" })
    });
    assert.equal(wrongTrackLogin.status, 400);

    const womenPeers = await fetch(`${ctx.baseUrl}/api/chat/peers`, {
      headers: { Authorization: `Bearer ${priyaLogin.token}` }
    }).then((r) => r.json());
    assert.ok(womenPeers.peers.every((peer) => peer.gender === "women"));

    // Men blocked from Women-Only Sanctuary (403); Women allowed
    const manBlockedWomen = await fetch(`${ctx.baseUrl}/api/chat/rooms/room-women`, {
      headers: { Authorization: `Bearer ${arjunLogin.token}` }
    });
    assert.equal(manBlockedWomen.status, 403);

    const womanPostWomen = await fetch(`${ctx.baseUrl}/api/chat/rooms/room-women`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${priyaLogin.token}` },
      body: JSON.stringify({ text: "Safe women-only circle check-in!" })
    });
    assert.equal(womanPostWomen.status, 201);

    // Women blocked from Men-Only Brotherhood (403); Men allowed
    const womanBlockedMen = await fetch(`${ctx.baseUrl}/api/chat/rooms/room-men`, {
      headers: { Authorization: `Bearer ${priyaLogin.token}` }
    });
    assert.equal(womanBlockedMen.status, 403);

    const manPostMen = await fetch(`${ctx.baseUrl}/api/chat/rooms/room-men`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${arjunLogin.token}` },
      body: JSON.stringify({ text: "Safe men-only fitness check-in!" })
    });
    assert.equal(manPostMen.status, 201);

    // Community Lounge allows BOTH women and men to chat together
    const pGen = await fetch(`${ctx.baseUrl}/api/chat/rooms/room-general`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${priyaLogin.token}` },
      body: JSON.stringify({ text: "Hello everyone from Priya!" })
    });
    const aGen = await fetch(`${ctx.baseUrl}/api/chat/rooms/room-general`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${arjunLogin.token}` },
      body: JSON.stringify({ text: "Hello Priya from Arjun!" })
    });
    assert.equal(pGen.status, 201);
    assert.equal(aGen.status, 201);

    // Private friend chat stays same-track; the shared lounge supports cross-track conversation.
    const dmBeforeFriend = await fetch(`${ctx.baseUrl}/api/chat/dm/${arjunLogin.user.userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${priyaLogin.token}` },
      body: JSON.stringify({ text: "Blocked before friend request" })
    });
    assert.equal(dmBeforeFriend.status, 403);

    const crossTrackRequest = await fetch(`${ctx.baseUrl}/api/friends/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${priyaLogin.token}` },
      body: JSON.stringify({ toUserId: arjunLogin.user.userId })
    });
    assert.equal(crossTrackRequest.status, 403);

    // A second men's account can receive a same-track friend request and unlock private chat.
    const rohanLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "rohan@sakhicare.org", password: "SakhiDemo@123" })
    }).then((r) => r.json());
    const sendFr = await fetch(`${ctx.baseUrl}/api/friends/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${arjunLogin.token}` },
      body: JSON.stringify({ toUserId: rohanLogin.user.userId })
    });
    assert.equal(sendFr.status, 201);
    const frData = await sendFr.json();

    // Pending request still blocks DM until accepted
    const dmWhilePending = await fetch(`${ctx.baseUrl}/api/chat/dm/${rohanLogin.user.userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${arjunLogin.token}` },
      body: JSON.stringify({ text: "Still pending" })
    });
    assert.equal(dmWhilePending.status, 403);

    // Rohan checks incoming requests and accepts
    const rohanFriends = await fetch(`${ctx.baseUrl}/api/friends`, {
      headers: { Authorization: `Bearer ${rohanLogin.token}` }
    }).then((r) => r.json());
    assert.equal(rohanFriends.incoming.length, 1);

    const acceptRes = await fetch(`${ctx.baseUrl}/api/friends/${frData.request.requestId}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${rohanLogin.token}` },
      body: JSON.stringify({ action: "accept" })
    });
    assert.equal(acceptRes.status, 200);

    // Now Arjun & Rohan can chat 1-on-1 freely
    const dmSend = await fetch(`${ctx.baseUrl}/api/chat/dm/${rohanLogin.user.userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${arjunLogin.token}` },
      body: JSON.stringify({ text: "Hey Rohan, thanks for accepting!" })
    });
    assert.equal(dmSend.status, 201);

    const rohanReadsDm = await fetch(`${ctx.baseUrl}/api/chat/dm/${arjunLogin.user.userId}`, {
      headers: { Authorization: `Bearer ${rohanLogin.token}` }
    }).then((r) => r.json());
    assert.equal(rohanReadsDm.messages.length, 1);
    assert.equal(rohanReadsDm.messages[0].text, "Hey Rohan, thanks for accepting!");

    // Custom Friend Group Chat: create open group, message in group, and verify Women-Only group rejects Men (403)
    const createGrpRes = await fetch(`${ctx.baseUrl}/api/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${priyaLogin.token}` },
      body: JSON.stringify({
        name: "Evening Tea & Steps Crew",
        audience: "all",
        memberIds: [arjunLogin.user.userId]
      })
    });
    assert.equal(createGrpRes.status, 201);
    const createdGrp = await createGrpRes.json();

    const grpMsgRes = await fetch(`${ctx.baseUrl}/api/groups/${createdGrp.group.groupId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${arjunLogin.token}` },
      body: JSON.stringify({ text: "Excited for our group walk!" })
    });
    assert.equal(grpMsgRes.status, 201);

    const manBlockedWomenGrp = await fetch(`${ctx.baseUrl}/api/groups/grp-sakhi-sisters/join`, {
      method: "POST",
      headers: { Authorization: `Bearer ${arjunLogin.token}` }
    });
    assert.equal(manBlockedWomenGrp.status, 403);
  } finally {
    await ctx.cleanup();
  }
});
