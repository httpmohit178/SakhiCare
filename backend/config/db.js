const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const User = require("../models/User");
const Circle = require("../models/Circle");
const Post = require("../models/Post");
const Event = require("../models/Event");
const Clinic = require("../models/Clinic");
const Question = require("../models/Question");
const ScoreState = require("../models/ScoreState");
const Story = require("../models/Story");
const Poll = require("../models/Poll");
const JournalEntry = require("../models/JournalEntry");
const Appointment = require("../models/Appointment");
const FriendRequest = require("../models/FriendRequest");
const GroupChat = require("../models/GroupChat");
const { MedSchedule, detectMedConflicts } = require("../models/MedSchedule");
const { SEED_DATA } = require("../services/seedData");

function makePairKey(a, b) {
  return [String(a), String(b)].sort().join("__");
}

const DEFAULT_FRIEND_SEED = [
  {
    requestId: "fr-seed-priya-kavita",
    pairKey: makePairKey("user-priya", "user-kavita"),
    fromUserId: "user-priya",
    fromName: "Priya Sharma",
    fromGender: "women",
    toUserId: "user-kavita",
    toName: "Kavita Didi",
    toGender: "women",
    status: "accepted"
  }
];

const DEFAULT_GROUPS_SEED = [
  {
    groupId: "grp-wellness-crew",
    name: "Morning Walk & Nutrition Squad",
    audience: "all",
    createdBy: "user-kavita",
    creatorName: "Kavita Didi",
    memberIds: ["user-kavita", "user-priya", "user-arjun"],
    messages: [
      {
        id: "gmsg-init-1",
        groupId: "grp-wellness-crew",
        userId: "user-kavita",
        author: "Kavita Didi",
        role: "facilitator",
        gender: "women",
        text: "Welcome to our Friend Group Chat! Women & men can invite friends here to track daily walks & iron-rich meals.",
        time: "09:30 AM"
      }
    ]
  },
  {
    groupId: "grp-sakhi-sisters",
    name: "Sakhi Sisters Inner Group",
    audience: "women",
    createdBy: "user-priya",
    creatorName: "Priya Sharma",
    memberIds: ["user-priya", "user-kavita"],
    messages: [
      {
        id: "gmsg-init-2",
        groupId: "grp-sakhi-sisters",
        userId: "user-priya",
        author: "Priya Sharma",
        role: "member",
        gender: "women",
        text: "Private women-only friend group chat — invite trusted women friends anytime!",
        time: "09:35 AM"
      }
    ]
  }
];

function sanitizeUser(u) {
  if (!u) return null;
  const { passwordHash, _id, __v, ...safe } = u;
  return safe;
}

function defaultScore(profileKey) {
  return {
    profileKey,
    sakhiPoints: profileKey === "default" ? 140 : 50,
    streakDays: 1,
    mythBestScore: 0,
    thaliCompleted: 0,
    memoryBestMoves: null,
    spinCompleted: 0,
    badges: ["Early Learner"]
  };
}

function createJsonRepository(dbPath) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(
      dbPath,
      JSON.stringify(
        {
          ...SEED_DATA,
          scoresByProfile: { default: SEED_DATA.scoreState }
        },
        null,
        2
      ),
      "utf8"
    );
  }

  const read = () => {
    const db = JSON.parse(fs.readFileSync(dbPath, "utf8"));
    if (!db.users) db.users = JSON.parse(JSON.stringify(SEED_DATA.users));
    if (!db.users.some((user) => user.userId === "user-rohan")) {
      db.users.push(SEED_DATA.users.find((user) => user.userId === "user-rohan"));
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf8");
    }
    if (!db.stories) db.stories = JSON.parse(JSON.stringify(SEED_DATA.stories));
    if (!db.polls) db.polls = JSON.parse(JSON.stringify(SEED_DATA.polls));
    if (!db.journalEntries) db.journalEntries = JSON.parse(JSON.stringify(SEED_DATA.journalEntries));
    if (!db.appointments) db.appointments = [];
    if (!db.friendRequests) db.friendRequests = JSON.parse(JSON.stringify(DEFAULT_FRIEND_SEED));
    if (!db.groupChats) db.groupChats = JSON.parse(JSON.stringify(DEFAULT_GROUPS_SEED));
    if (!db.medSchedules) {
      db.medSchedules = [
        { medId: "med-seed-1", profileKey: "default", name: "Iron & Folic Acid (IFA)", category: "iron", time24: "08:30", notes: "Take with lemon/amla water", takenToday: true, streakCount: 5 },
        { medId: "med-seed-2", profileKey: "default", name: "Calcium + Vit D", category: "calcium", time24: "20:00", notes: "Spaced safely after dinner", takenToday: false, streakCount: 4 }
      ];
    }
    if (!db.scoresByProfile) db.scoresByProfile = { default: db.scoreState || SEED_DATA.scoreState };
    return db;
  };
  const write = (data) => fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf8");

  const getScoreObj = (db, profileKey = "default") => {
    if (!db.scoresByProfile[profileKey]) {
      db.scoresByProfile[profileKey] = defaultScore(profileKey);
    }
    return db.scoresByProfile[profileKey];
  };

  return {
    mode: "json-fallback",
    async findUserByEmail(email) {
      const db = read();
      return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
    },
    async findUserById(userId) {
      const db = read();
      return sanitizeUser(db.users.find((u) => u.userId === userId) || null);
    },
    async listPeers() {
      const db = read();
      return db.users.map((u) => {
        const s = sanitizeUser(u);
        return {
          userId: s.userId,
          name: s.name,
          role: s.role,
          gender: s.gender || "women",
          avatarEmoji: s.avatarEmoji || "🌸",
          preferredLanguage: s.preferredLanguage || "en"
        };
      });
    },
    async createUser({ name, email, passwordHash, role, gender, preferredLanguage, avatarEmoji }) {
      const db = read();
      if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        return { error: "An account with this email already exists.", status: 409 };
      }
      const normalizedGender = gender === "men" ? "men" : "women";
      const user = {
        userId: `user-${Date.now()}`,
        name: name.slice(0, 60),
        email: email.toLowerCase().slice(0, 100),
        passwordHash,
        role: role === "facilitator" ? "facilitator" : "member",
        gender: normalizedGender,
        preferredLanguage: preferredLanguage || "en",
        avatarEmoji: avatarEmoji || (role === "facilitator" ? "👩‍⚕️" : normalizedGender === "men" ? "🏃‍♂️" : "🌸")
      };
      db.users.push(user);
      getScoreObj(db, user.userId);
      write(db);
      return { user: sanitizeUser(user) };
    },
    async updateUserGender(userId, gender) {
      const db = read();
      const user = db.users.find((u) => u.userId === userId);
      if (!user) return null;
      user.gender = gender === "men" ? "men" : "women";
      write(db);
      return sanitizeUser(user);
    },
    async getBootstrap(profileKey = "default") {
      const db = read();
      const scoreState = getScoreObj(db, profileKey);
      return {
        circles: db.circles,
        posts: db.posts,
        events: db.events,
        clinics: db.clinics,
        stories: db.stories,
        polls: db.polls,
        journalEntries: db.journalEntries.filter((j) => j.profileKey === profileKey || j.profileKey === "default").slice(0, 10),
        appointments: db.appointments.filter((a) => a.profileKey === profileKey || a.profileKey === "default"),
        cyclePhases: SEED_DATA.cyclePhases,
        ancMilestones: SEED_DATA.ancMilestones,
        screeningChecklists: SEED_DATA.screeningChecklists,
        communityLeaderboard: SEED_DATA.communityLeaderboard,
        guides: SEED_DATA.guides,
        games: SEED_DATA.games,
        scoreState,
        publicQuestions: db.questions.filter((q) => q.isPublicAnonymized && q.status === "answered")
      };
    },
    async findClinics({ q, freeOnly, open24 }) {
      const db = read();
      return db.clinics.filter((c) => {
        if (freeOnly && !c.freeCare) return false;
        if (open24 && !c.open24x7) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.services.some((s) => s.toLowerCase().includes(q))
        );
      });
    },
    async toggleCircle(circleId) {
      const db = read();
      const circle = db.circles.find((c) => c.circleId === circleId);
      if (!circle) return null;
      circle.joined = !circle.joined;
      circle.membersCount += circle.joined ? 1 : -1;
      write(db);
      return circle;
    },
    async createPost({ circleId, userId, author, title, body, isAnonymous, profileKey = "default" }) {
      const db = read();
      const exists = db.circles.some((c) => c.circleId === circleId);
      if (!exists) return { error: "Circle not found", status: 404 };

      const newPost = {
        postId: `post-${Date.now()}`,
        circleId,
        userId: userId || null,
        author: isAnonymous ? `Sakhi-${Math.floor(100 + Math.random() * 900)} (Anonymous)` : author || "Sakhi Member",
        isAnonymous: Boolean(isAnonymous),
        badge: isAnonymous ? "Protected Alias" : userId ? "Verified Member" : "Circle Member",
        timeAgo: "Just now",
        title: title.slice(0, 140),
        body: body.slice(0, 1000),
        reactions: { helpful: 0, strength: 0, meToo: 0 },
        replies: []
      };
      db.posts.unshift(newPost);
      const score = getScoreObj(db, profileKey);
      score.sakhiPoints += 15;
      write(db);
      return { post: newPost, scoreState: score };
    },
    async deletePost(postId, userId, isAdmin = false) {
      const db = read();
      const idx = db.posts.findIndex((p) => p.postId === postId);
      if (idx === -1) return { error: "Post not found", status: 404 };
      if (!isAdmin && db.posts[idx].userId && db.posts[idx].userId !== userId) {
        return { error: "You can only delete your own posts.", status: 403 };
      }
      db.posts.splice(idx, 1);
      write(db);
      return { deleted: true, postId };
    },
    async reactToPost(postId, type) {
      const db = read();
      const post = db.posts.find((p) => p.postId === postId);
      if (!post) return null;
      post.reactions[type] = (post.reactions[type] || 0) + 1;
      write(db);
      return post;
    },
    async replyToPost(postId, { author, text, isAnonymous, profileKey = "default" }) {
      const db = read();
      const post = db.posts.find((p) => p.postId === postId);
      if (!post) return null;
      post.replies.push({
        replyId: `rep-${Date.now()}`,
        author: isAnonymous ? "Anonymous Sakhi" : author || "Sakhi Member",
        text: text.slice(0, 600),
        timeAgo: "Just now"
      });
      const score = getScoreObj(db, profileKey);
      score.sakhiPoints += 5;
      write(db);
      return { post, scoreState: score };
    },
    async toggleEventRsvp(eventId) {
      const db = read();
      const evt = db.events.find((e) => e.eventId === eventId);
      if (!evt) return null;
      evt.rsvped = !evt.rsvped;
      evt.rsvpCount += evt.rsvped ? 1 : -1;
      write(db);
      return evt;
    },
    async createQuestion({ alias, category, language, question, allowAnonymizedSharing }) {
      const db = read();
      const entry = {
        questionId: `q-${Date.now()}`,
        trackingCode: `SKH-${Math.floor(1000 + Math.random() * 9000)}`,
        alias: (alias || "Private-Sakhi").slice(0, 40),
        category: category || "General Wellness",
        language: language || "en",
        question: question.slice(0, 1200),
        status: "pending",
        isPublicAnonymized: Boolean(allowAnonymizedSharing),
        submittedAt: new Date().toISOString().slice(0, 10),
        facilitatorName: null,
        answer: null
      };
      db.questions.unshift(entry);
      write(db);
      return entry;
    },
    async getQuestions({ code, role }) {
      const db = read();
      if (code) {
        return { question: db.questions.find((q) => q.trackingCode.toUpperCase() === code) || null };
      }
      if (role === "facilitator") {
        return { questions: db.questions };
      }
      return { publicQuestions: db.questions.filter((q) => q.isPublicAnonymized && q.status === "answered") };
    },
    async answerQuestion(questionId, { answer, facilitatorName }) {
      const db = read();
      const q = db.questions.find((item) => item.questionId === questionId);
      if (!q) return null;
      q.answer = answer.slice(0, 1500);
      q.facilitatorName = facilitatorName || "Kavita Didi (Trained Facilitator)";
      q.status = "answered";
      write(db);
      return q;
    },
    async recordGameScore({ game, score, moves, pointsEarned, profileKey = "default" }) {
      const db = read();
      const scoreState = getScoreObj(db, profileKey);
      const points = Math.max(0, Math.min(200, Number(pointsEarned || 0)));
      scoreState.sakhiPoints += points;
      if (game === "myth" && typeof score === "number") {
        scoreState.mythBestScore = Math.max(scoreState.mythBestScore || 0, score);
        if (score >= 6 && !scoreState.badges.includes("Myth Buster")) {
          scoreState.badges.push("Myth Buster");
        }
      }
      if (game === "thali") {
        scoreState.thaliCompleted = (scoreState.thaliCompleted || 0) + 1;
        if (!scoreState.badges.includes("Iron Champion")) {
          scoreState.badges.push("Iron Champion");
        }
      }
      if (game === "memory" && typeof moves === "number") {
        const prev = scoreState.memoryBestMoves;
        scoreState.memoryBestMoves = prev == null ? moves : Math.min(prev, moves);
        if (!scoreState.badges.includes("Memory Star")) {
          scoreState.badges.push("Memory Star");
        }
      }
      if (game === "spin") {
        scoreState.spinCompleted = (scoreState.spinCompleted || 0) + 1;
        if (!scoreState.badges.includes("Wellness Explorer")) {
          scoreState.badges.push("Wellness Explorer");
        }
      }
      write(db);
      return scoreState;
    },
    async applaudStory(storyId, profileKey = "default") {
      const db = read();
      const story = db.stories.find((s) => s.storyId === storyId);
      if (!story) return null;
      story.applauseCount = (story.applauseCount || 0) + 1;
      const scoreState = getScoreObj(db, profileKey);
      scoreState.sakhiPoints += 5;
      write(db);
      return { story, scoreState };
    },
    async votePoll(pollId, optionId, profileKey = "default") {
      const db = read();
      const poll = db.polls.find((p) => p.pollId === pollId);
      if (!poll) return null;
      const opt = poll.options.find((o) => o.optionId === optionId);
      if (!opt) return null;
      opt.votes += 1;
      const scoreState = getScoreObj(db, profileKey);
      scoreState.sakhiPoints += 5;
      write(db);
      return { poll, scoreState };
    },
    async addJournalEntry({ profileKey = "default", mood, energy, note }) {
      const db = read();
      const entry = {
        entryId: `j-${Date.now()}`,
        profileKey,
        dateLabel: "Just now",
        mood: String(mood || "Calm").slice(0, 30),
        energy: Math.max(1, Math.min(5, Number(energy || 3))),
        note: String(note || "").slice(0, 300)
      };
      db.journalEntries.unshift(entry);
      const scoreState = getScoreObj(db, profileKey);
      scoreState.sakhiPoints += 10;
      if (!scoreState.badges.includes("Daily Tracker")) {
        scoreState.badges.push("Daily Tracker");
      }
      write(db);
      return {
        entry,
        journalEntries: db.journalEntries.filter((j) => j.profileKey === profileKey || j.profileKey === "default").slice(0, 10),
        scoreState
      };
    },
    async createAppointment({ profileKey = "default", clinicId, clinicName, patientAlias, gender, visitType, preferredDate, timeSlot, notes }) {
      const db = read();
      const entry = {
        appointmentId: `apt-${Date.now()}`,
        bookingCode: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
        profileKey,
        clinicId,
        clinicName,
        patientAlias: (patientAlias || "Community Member").slice(0, 50),
        gender: gender === "men" ? "men" : "women",
        visitType: (visitType || "Routine Checkup").slice(0, 80),
        preferredDate: preferredDate || new Date().toISOString().slice(0, 10),
        timeSlot: timeSlot || "10:00 AM – 12:00 PM",
        notes: String(notes || "").slice(0, 300),
        status: "confirmed"
      };
      db.appointments.unshift(entry);
      const scoreState = getScoreObj(db, profileKey);
      scoreState.sakhiPoints += 10;
      write(db);
      return { appointment: entry, scoreState };
    },
    async createClinic({ name, type, district, distanceKm, freeCare, open24x7, hours, phone, services, notes }) {
      const db = read();
      const clinic = {
        clinicId: `clinic-${Date.now()}`,
        name: name.slice(0, 100),
        type: type || "Community Health Center",
        district: district || "Central Block",
        distanceKm: Math.max(0.2, Number(distanceKm || 2.0)),
        verified: true,
        freeCare: Boolean(freeCare),
        open24x7: Boolean(open24x7),
        femaleStaff: true,
        hours: hours || "Mon–Sat · 9:00 AM – 6:00 PM",
        phone: phone || "104",
        services: Array.isArray(services) && services.length ? services : ["General Consultation", "BP & Sugar Screening"],
        notes: notes || "Reviewed by MitraWell Coordinator."
      };
      db.clinics.unshift(clinic);
      write(db);
      return clinic;
    },
    async createPoll({ circleId, question, options }) {
      const db = read();
      const poll = {
        pollId: `poll-${Date.now()}`,
        circleId: circleId || "circle-partners",
        question: question.slice(0, 160),
        options: options.slice(0, 4).map((label, i) => ({
          optionId: `opt-${Date.now()}-${i}`,
          label: String(label).slice(0, 80),
          votes: 0
        }))
      };
      db.polls.unshift(poll);
      write(db);
      return poll;
    },
    async getAnalytics() {
      const db = read();
      const womenUsers = db.users.filter((u) => u.gender !== "men").length;
      const menUsers = db.users.filter((u) => u.gender === "men").length;
      const answeredQuestions = db.questions.filter((q) => q.status === "answered").length;
      const pendingQuestions = db.questions.filter((q) => q.status === "pending").length;
      const totalVotes = db.polls.reduce((acc, p) => acc + p.options.reduce((s, o) => s + (o.votes || 0), 0), 0);
      const totalReactions = db.posts.reduce(
        (acc, p) => acc + (p.reactions?.helpful || 0) + (p.reactions?.strength || 0) + (p.reactions?.meToo || 0),
        0
      );
      const categoryCounts = {};
      db.questions.forEach((q) => {
        categoryCounts[q.category] = (categoryCounts[q.category] || 0) + 1;
      });
      return {
        totals: {
          users: db.users.length,
          womenUsers,
          menUsers,
          circles: db.circles.length,
          posts: db.posts.length,
          reactions: totalReactions,
          clinics: db.clinics.length,
          bookings: db.appointments.length,
          answeredQuestions,
          pendingQuestions,
          pollVotes: totalVotes
        },
        qaByCategory: Object.entries(categoryCounts).map(([category, count]) => ({ category, count })),
        weeklyActivity: [
          { day: "Mon", interactions: 42 },
          { day: "Tue", interactions: 58 },
          { day: "Wed", interactions: 67 },
          { day: "Thu", interactions: 74 },
          { day: "Fri", interactions: 89 },
          { day: "Sat", interactions: 105 },
          { day: "Sun", interactions: 94 + db.posts.length + db.appointments.length }
        ]
      };
    },
    async getFriendsState(userId) {
      const db = read();
      const mine = db.friendRequests.filter((r) => r.fromUserId === userId || r.toUserId === userId);
      const friendIds = [];
      const incoming = [];
      const outgoing = [];
      mine.forEach((r) => {
        if (r.status === "accepted") {
          friendIds.push(r.fromUserId === userId ? r.toUserId : r.fromUserId);
        } else if (r.status === "pending") {
          if (r.toUserId === userId) incoming.push(r);
          else outgoing.push(r);
        }
      });
      return { friendIds, incoming, outgoing, relationships: mine };
    },
    async areFriends(userA, userB) {
      const db = read();
      const key = makePairKey(userA, userB);
      const left = db.users.find((user) => user.userId === userA);
      const right = db.users.find((user) => user.userId === userB);
      return Boolean(left && right && left.gender === right.gender && db.friendRequests.some((r) => r.pairKey === key && r.status === "accepted"));
    },
    async sendFriendRequest({ fromUser, toUserId }) {
      const db = read();
      const target = db.users.find((u) => u.userId === toUserId);
      if (!target) return { error: "Recipient user not found.", status: 404 };
      if (target.userId === fromUser.userId) return { error: "Cannot send a friend request to yourself.", status: 400 };
      if (target.gender !== fromUser.gender) return { error: "Friend requests and private chats are for people on the same track. Use the Community Lounge to meet everyone.", status: 403 };
      const pairKey = makePairKey(fromUser.userId, toUserId);
      const existing = db.friendRequests.find((r) => r.pairKey === pairKey);
      if (existing) {
        if (existing.status === "accepted") return { error: "You are already friends.", status: 409 };
        if (existing.status === "pending") {
          if (existing.fromUserId === toUserId) {
            existing.status = "accepted";
            write(db);
            return { request: existing, autoAccepted: true };
          }
          return { error: "Friend request already sent.", status: 409 };
        }
        // declined -> reopen request cleanly
        existing.fromUserId = fromUser.userId;
        existing.fromName = fromUser.name;
        existing.fromGender = fromUser.gender === "men" ? "men" : "women";
        existing.toUserId = target.userId;
        existing.toName = target.name;
        existing.toGender = target.gender === "men" ? "men" : "women";
        existing.status = "pending";
        write(db);
        return { request: existing };
      }
      const entry = {
        requestId: `fr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        pairKey,
        fromUserId: fromUser.userId,
        fromName: fromUser.name,
        fromGender: fromUser.gender === "men" ? "men" : "women",
        toUserId: target.userId,
        toName: target.name,
        toGender: target.gender === "men" ? "men" : "women",
        status: "pending"
      };
      db.friendRequests.unshift(entry);
      write(db);
      return { request: entry };
    },
    async respondFriendRequest({ requestId, userId, action }) {
      const db = read();
      const idx = db.friendRequests.findIndex((r) => r.requestId === requestId);
      if (idx === -1) return { error: "Friend request not found.", status: 404 };
      const reqItem = db.friendRequests[idx];
      if (action === "accept" || action === "decline") {
        if (reqItem.toUserId !== userId) return { error: "Only the recipient can respond to this request.", status: 403 };
        if (reqItem.status !== "pending") return { error: "Request is no longer pending.", status: 400 };
        reqItem.status = action === "accept" ? "accepted" : "declined";
        write(db);
        return { request: reqItem };
      }
      if (action === "cancel") {
        if (reqItem.fromUserId !== userId) return { error: "Only the sender can cancel this request.", status: 403 };
        db.friendRequests.splice(idx, 1);
        write(db);
        return { removed: true, request: reqItem };
      }
      if (action === "unfriend") {
        if (reqItem.fromUserId !== userId && reqItem.toUserId !== userId) {
          return { error: "Not authorized to remove this connection.", status: 403 };
        }
        db.friendRequests.splice(idx, 1);
        write(db);
        return { removed: true, request: reqItem };
      }
      return { error: "Unsupported action.", status: 400 };
    },
    async listGroups() {
      const db = read();
      return db.groupChats;
    },
    async findGroupById(groupId) {
      const db = read();
      return db.groupChats.find((g) => g.groupId === groupId) || null;
    },
    async createGroup({ name, audience = "all", creator, memberIds = [] }) {
      const db = read();
      const normAudience = ["women", "men", "all"].includes(audience) ? audience : "all";
      const uniqueMembers = Array.from(new Set([creator.userId, ...memberIds.map(String)]));
      const grp = {
        groupId: `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: String(name || "Friend Wellness Group").trim().slice(0, 60),
        audience: normAudience,
        createdBy: creator.userId,
        creatorName: creator.name,
        memberIds: uniqueMembers,
        messages: [
          {
            id: `gmsg-${Date.now()}`,
            groupId: "",
            userId: creator.userId,
            author: creator.name,
            role: creator.role || "member",
            gender: creator.gender === "men" ? "men" : "women",
            text: `Created group "${String(name || "Friend Wellness Group").trim().slice(0, 60)}". Say hello!`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]
      };
      grp.messages[0].groupId = grp.groupId;
      db.groupChats.unshift(grp);
      write(db);
      return grp;
    },
    async joinGroup(groupId, user) {
      const db = read();
      const grp = db.groupChats.find((g) => g.groupId === groupId);
      if (!grp) return { error: "Group chat not found.", status: 404 };
      if (grp.audience === "women" && user.gender !== "women") {
        return { error: "This Friend Group is restricted to Women accounts only.", status: 403 };
      }
      if (grp.audience === "men" && user.gender !== "men") {
        return { error: "This Friend Group is restricted to Men accounts only.", status: 403 };
      }
      if (!grp.memberIds.includes(user.userId)) {
        grp.memberIds.push(user.userId);
        write(db);
      }
      return { group: grp };
    },
    async addGroupMessage(groupId, user, rawText) {
      const db = read();
      const grp = db.groupChats.find((g) => g.groupId === groupId);
      if (!grp) return { error: "Group chat not found.", status: 404 };
      if (grp.audience === "women" && user.gender !== "women") {
        return { error: "Women-Only group restriction.", status: 403 };
      }
      if (grp.audience === "men" && user.gender !== "men") {
        return { error: "Men-Only group restriction.", status: 403 };
      }
      if (!grp.memberIds.includes(user.userId)) grp.memberIds.push(user.userId);
      const text = String(rawText || "").trim().slice(0, 600);
      if (!text) return { error: "Message text is required.", status: 400 };
      const msg = {
        id: `gmsg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        groupId,
        userId: user.userId,
        author: user.name,
        role: user.role || "member",
        gender: user.gender === "men" ? "men" : "women",
        text,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };
      grp.messages.push(msg);
      if (grp.messages.length > 80) grp.messages.shift();
      write(db);
      return { message: msg, group: grp };
    },
    async listMeds(profileKey = "default") {
      const db = read();
      const meds = db.medSchedules
        .filter((m) => m.profileKey === profileKey || m.profileKey === "default")
        .sort((a, b) => a.time24.localeCompare(b.time24));
      return { meds, conflicts: detectMedConflicts(meds) };
    },
    async addMed({ profileKey = "default", name, category = "other", time24 = "08:00", notes = "" }) {
      const db = read();
      const item = {
        medId: `med-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        profileKey,
        name: String(name || "Supplement").trim().slice(0, 80),
        category: ["iron", "calcium", "thyroid", "vitamin_d", "bp", "other"].includes(category) ? category : "other",
        time24: /^\d{2}:\d{2}$/.test(String(time24)) ? time24 : "08:00",
        notes: String(notes || "").trim().slice(0, 200),
        takenToday: false,
        streakCount: 0
      };
      db.medSchedules.push(item);
      write(db);
      const meds = db.medSchedules
        .filter((m) => m.profileKey === profileKey || m.profileKey === "default")
        .sort((a, b) => a.time24.localeCompare(b.time24));
      return { med: item, meds, conflicts: detectMedConflicts(meds) };
    },
    async toggleMedDose(medId, profileKey = "default") {
      const db = read();
      const item = db.medSchedules.find((m) => m.medId === medId);
      if (!item) return null;
      item.takenToday = !item.takenToday;
      item.streakCount = Math.max(0, (item.streakCount || 0) + (item.takenToday ? 1 : -1));
      const score = getScoreObj(db, profileKey);
      if (item.takenToday) score.sakhiPoints += 5;
      write(db);
      const meds = db.medSchedules
        .filter((m) => m.profileKey === profileKey || m.profileKey === "default")
        .sort((a, b) => a.time24.localeCompare(b.time24));
      return { med: item, meds, conflicts: detectMedConflicts(meds), scoreState: score };
    },
    async deleteMed(medId, profileKey = "default") {
      const db = read();
      db.medSchedules = db.medSchedules.filter((m) => m.medId !== medId);
      write(db);
      const meds = db.medSchedules
        .filter((m) => m.profileKey === profileKey || m.profileKey === "default")
        .sort((a, b) => a.time24.localeCompare(b.time24));
      return { deleted: true, meds, conflicts: detectMedConflicts(meds) };
    }
  };
}

async function seedMongoIfEmpty() {
  if ((await User.countDocuments()) === 0) await User.insertMany(SEED_DATA.users);
  const demoRohan = SEED_DATA.users.find((user) => user.userId === "user-rohan");
  await User.updateOne({ userId: demoRohan.userId }, { $setOnInsert: demoRohan }, { upsert: true });
  if ((await Circle.countDocuments()) === 0) await Circle.insertMany(SEED_DATA.circles);
  if ((await Post.countDocuments()) === 0) await Post.insertMany(SEED_DATA.posts);
  if ((await Event.countDocuments()) === 0) await Event.insertMany(SEED_DATA.events);
  if ((await Clinic.countDocuments()) === 0) await Clinic.insertMany(SEED_DATA.clinics);
  if ((await Question.countDocuments()) === 0) await Question.insertMany(SEED_DATA.questions);
  if ((await Story.countDocuments()) === 0) await Story.insertMany(SEED_DATA.stories);
  if ((await Poll.countDocuments()) === 0) await Poll.insertMany(SEED_DATA.polls);
  if ((await JournalEntry.countDocuments()) === 0) await JournalEntry.insertMany(SEED_DATA.journalEntries);
  if ((await FriendRequest.countDocuments()) === 0) await FriendRequest.insertMany(DEFAULT_FRIEND_SEED);
  if ((await GroupChat.countDocuments()) === 0) await GroupChat.insertMany(DEFAULT_GROUPS_SEED);
  if ((await ScoreState.countDocuments({ profileKey: "default" })) === 0) {
    await ScoreState.create(SEED_DATA.scoreState);
  }
}

function createMongoRepository() {
  async function getOrCreateScore(profileKey = "default") {
    let doc = await ScoreState.findOne({ profileKey });
    if (!doc) {
      doc = await ScoreState.create(defaultScore(profileKey));
    }
    return doc;
  }

  return {
    mode: "mongodb",
    async findUserByEmail(email) {
      return User.findOne({ email: email.toLowerCase() }).lean();
    },
    async findUserById(userId) {
      const user = await User.findOne({ userId }).lean();
      return sanitizeUser(user);
    },
    async listPeers() {
      const users = await User.find().lean();
      return users.map((u) => ({
        userId: u.userId,
        name: u.name,
        role: u.role,
        gender: u.gender || "women",
        avatarEmoji: u.avatarEmoji || "🌸",
        preferredLanguage: u.preferredLanguage || "en"
      }));
    },
    async createUser({ name, email, passwordHash, role, gender, preferredLanguage, avatarEmoji }) {
      const exists = await User.exists({ email: email.toLowerCase() });
      if (exists) return { error: "An account with this email already exists.", status: 409 };
      const normalizedGender = gender === "men" ? "men" : "women";
      const doc = await User.create({
        userId: `user-${Date.now()}`,
        name: name.slice(0, 60),
        email: email.toLowerCase().slice(0, 100),
        passwordHash,
        role: role === "facilitator" ? "facilitator" : "member",
        gender: normalizedGender,
        preferredLanguage: preferredLanguage || "en",
        avatarEmoji: avatarEmoji || (role === "facilitator" ? "👩‍⚕️" : normalizedGender === "men" ? "🏃‍♂️" : "🌸")
      });
      await getOrCreateScore(doc.userId);
      return { user: sanitizeUser(doc.toObject()) };
    },
    async updateUserGender(userId, gender) {
      const doc = await User.findOneAndUpdate(
        { userId },
        { gender: gender === "men" ? "men" : "women" },
        { new: true }
      ).lean();
      return sanitizeUser(doc);
    },
    async getBootstrap(profileKey = "default") {
      const [circles, posts, events, clinics, stories, polls, journalEntries, appointments, scoreDoc, publicQuestions] = await Promise.all([
        Circle.find().lean(),
        Post.find().sort({ createdAt: -1 }).lean(),
        Event.find().lean(),
        Clinic.find().sort({ distanceKm: 1 }).lean(),
        Story.find().lean(),
        Poll.find().lean(),
        JournalEntry.find({ profileKey: { $in: [profileKey, "default"] } }).sort({ createdAt: -1 }).limit(10).lean(),
        Appointment.find({ profileKey: { $in: [profileKey, "default"] } }).sort({ createdAt: -1 }).lean(),
        getOrCreateScore(profileKey),
        Question.find({ isPublicAnonymized: true, status: "answered" }).sort({ createdAt: -1 }).lean()
      ]);
      return {
        circles,
        posts,
        events,
        clinics,
        stories,
        polls,
        journalEntries,
        appointments,
        cyclePhases: SEED_DATA.cyclePhases,
        ancMilestones: SEED_DATA.ancMilestones,
        screeningChecklists: SEED_DATA.screeningChecklists,
        communityLeaderboard: SEED_DATA.communityLeaderboard,
        guides: SEED_DATA.guides,
        games: SEED_DATA.games,
        scoreState: scoreDoc.toObject ? scoreDoc.toObject() : scoreDoc,
        publicQuestions
      };
    },
    async findClinics({ q, freeOnly, open24 }) {
      const filter = {};
      if (freeOnly) filter.freeCare = true;
      if (open24) filter.open24x7 = true;
      const list = await Clinic.find(filter).sort({ distanceKm: 1 }).lean();
      if (!q) return list;
      return list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q) ||
          c.services.some((s) => s.toLowerCase().includes(q))
      );
    },
    async toggleCircle(circleId) {
      const circle = await Circle.findOne({ circleId });
      if (!circle) return null;
      circle.joined = !circle.joined;
      circle.membersCount += circle.joined ? 1 : -1;
      await circle.save();
      return circle.toObject();
    },
    async createPost({ circleId, userId, author, title, body, isAnonymous, profileKey = "default" }) {
      const exists = await Circle.exists({ circleId });
      if (!exists) return { error: "Circle not found", status: 404 };
      const post = await Post.create({
        postId: `post-${Date.now()}`,
        circleId,
        userId: userId || null,
        author: isAnonymous ? `Sakhi-${Math.floor(100 + Math.random() * 900)} (Anonymous)` : author || "Sakhi Member",
        isAnonymous: Boolean(isAnonymous),
        badge: isAnonymous ? "Protected Alias" : userId ? "Verified Member" : "Circle Member",
        timeAgo: "Just now",
        title: title.slice(0, 140),
        body: body.slice(0, 1000),
        reactions: { helpful: 0, strength: 0, meToo: 0 },
        replies: []
      });
      const doc = await getOrCreateScore(profileKey);
      doc.sakhiPoints += 15;
      await doc.save();
      return { post: post.toObject(), scoreState: doc.toObject() };
    },
    async deletePost(postId, userId, isAdmin = false) {
      const post = await Post.findOne({ postId });
      if (!post) return { error: "Post not found", status: 404 };
      if (!isAdmin && post.userId && post.userId !== userId) {
        return { error: "You can only delete your own posts.", status: 403 };
      }
      await Post.deleteOne({ postId });
      return { deleted: true, postId };
    },
    async reactToPost(postId, type) {
      return Post.findOneAndUpdate({ postId }, { $inc: { [`reactions.${type}`]: 1 } }, { new: true }).lean();
    },
    async replyToPost(postId, { author, text, isAnonymous, profileKey = "default" }) {
      const post = await Post.findOneAndUpdate(
        { postId },
        {
          $push: {
            replies: {
              replyId: `rep-${Date.now()}`,
              author: isAnonymous ? "Anonymous Sakhi" : author || "Sakhi Member",
              text: text.slice(0, 600),
              timeAgo: "Just now"
            }
          }
        },
        { new: true }
      ).lean();
      if (!post) return null;
      const doc = await getOrCreateScore(profileKey);
      doc.sakhiPoints += 5;
      await doc.save();
      return { post, scoreState: doc.toObject() };
    },
    async toggleEventRsvp(eventId) {
      const evt = await Event.findOne({ eventId });
      if (!evt) return null;
      evt.rsvped = !evt.rsvped;
      evt.rsvpCount += evt.rsvped ? 1 : -1;
      await evt.save();
      return evt.toObject();
    },
    async createQuestion({ alias, category, language, question, allowAnonymizedSharing }) {
      const entry = await Question.create({
        questionId: `q-${Date.now()}`,
        trackingCode: `SKH-${Math.floor(1000 + Math.random() * 9000)}`,
        alias: (alias || "Private-Sakhi").slice(0, 40),
        category: category || "General Wellness",
        language: language || "en",
        question: question.slice(0, 1200),
        status: "pending",
        isPublicAnonymized: Boolean(allowAnonymizedSharing),
        submittedAt: new Date().toISOString().slice(0, 10)
      });
      return entry.toObject();
    },
    async getQuestions({ code, role }) {
      if (code) {
        const q = await Question.findOne({ trackingCode: code }).lean();
        return { question: q || null };
      }
      if (role === "facilitator") {
        const questions = await Question.find().sort({ createdAt: -1 }).lean();
        return { questions };
      }
      const publicQuestions = await Question.find({ isPublicAnonymized: true, status: "answered" })
        .sort({ createdAt: -1 })
        .lean();
      return { publicQuestions };
    },
    async answerQuestion(questionId, { answer, facilitatorName }) {
      return Question.findOneAndUpdate(
        { questionId },
        {
          answer: answer.slice(0, 1500),
          facilitatorName: facilitatorName || "Kavita Didi (Trained Facilitator)",
          status: "answered"
        },
        { new: true }
      ).lean();
    },
    async recordGameScore({ game, score, moves, pointsEarned, profileKey = "default" }) {
      const doc = await getOrCreateScore(profileKey);
      const points = Math.max(0, Math.min(200, Number(pointsEarned || 0)));
      doc.sakhiPoints += points;
      if (game === "myth" && typeof score === "number") {
        doc.mythBestScore = Math.max(doc.mythBestScore || 0, score);
        if (score >= 6 && !doc.badges.includes("Myth Buster")) doc.badges.push("Myth Buster");
      }
      if (game === "thali") {
        doc.thaliCompleted = (doc.thaliCompleted || 0) + 1;
        if (!doc.badges.includes("Iron Champion")) doc.badges.push("Iron Champion");
      }
      if (game === "memory" && typeof moves === "number") {
        const prev = doc.memoryBestMoves;
        doc.memoryBestMoves = prev == null ? moves : Math.min(prev, moves);
        if (!doc.badges.includes("Memory Star")) doc.badges.push("Memory Star");
      }
      if (game === "spin") {
        doc.spinCompleted = (doc.spinCompleted || 0) + 1;
        if (!doc.badges.includes("Wellness Explorer")) doc.badges.push("Wellness Explorer");
      }
      await doc.save();
      return doc.toObject();
    },
    async applaudStory(storyId, profileKey = "default") {
      const story = await Story.findOneAndUpdate(
        { storyId },
        { $inc: { applauseCount: 1 } },
        { new: true }
      ).lean();
      if (!story) return null;
      const doc = await getOrCreateScore(profileKey);
      doc.sakhiPoints += 5;
      await doc.save();
      return { story, scoreState: doc.toObject() };
    },
    async votePoll(pollId, optionId, profileKey = "default") {
      const poll = await Poll.findOneAndUpdate(
        { pollId, "options.optionId": optionId },
        { $inc: { "options.$.votes": 1 } },
        { new: true }
      ).lean();
      if (!poll) return null;
      const doc = await getOrCreateScore(profileKey);
      doc.sakhiPoints += 5;
      await doc.save();
      return { poll, scoreState: doc.toObject() };
    },
    async addJournalEntry({ profileKey = "default", mood, energy, note }) {
      const entry = await JournalEntry.create({
        entryId: `j-${Date.now()}`,
        profileKey,
        dateLabel: "Just now",
        mood: String(mood || "Calm").slice(0, 30),
        energy: Math.max(1, Math.min(5, Number(energy || 3))),
        note: String(note || "").slice(0, 300)
      });
      const doc = await getOrCreateScore(profileKey);
      doc.sakhiPoints += 10;
      if (!doc.badges.includes("Daily Tracker")) doc.badges.push("Daily Tracker");
      await doc.save();
      const journalEntries = await JournalEntry.find({ profileKey: { $in: [profileKey, "default"] } })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
      return { entry: entry.toObject(), journalEntries, scoreState: doc.toObject() };
    },
    async createAppointment({ profileKey = "default", clinicId, clinicName, patientAlias, gender, visitType, preferredDate, timeSlot, notes }) {
      const entry = await Appointment.create({
        appointmentId: `apt-${Date.now()}`,
        bookingCode: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
        profileKey,
        clinicId,
        clinicName,
        patientAlias: (patientAlias || "Community Member").slice(0, 50),
        gender: gender === "men" ? "men" : "women",
        visitType: (visitType || "Routine Checkup").slice(0, 80),
        preferredDate: preferredDate || new Date().toISOString().slice(0, 10),
        timeSlot: timeSlot || "10:00 AM – 12:00 PM",
        notes: String(notes || "").slice(0, 300),
        status: "confirmed"
      });
      const doc = await getOrCreateScore(profileKey);
      doc.sakhiPoints += 10;
      await doc.save();
      return { appointment: entry.toObject(), scoreState: doc.toObject() };
    },
    async createClinic({ name, type, district, distanceKm, freeCare, open24x7, hours, phone, services, notes }) {
      const clinic = await Clinic.create({
        clinicId: `clinic-${Date.now()}`,
        name: name.slice(0, 100),
        type: type || "Community Health Center",
        district: district || "Central Block",
        distanceKm: Math.max(0.2, Number(distanceKm || 2.0)),
        verified: true,
        freeCare: Boolean(freeCare),
        open24x7: Boolean(open24x7),
        femaleStaff: true,
        hours: hours || "Mon–Sat · 9:00 AM – 6:00 PM",
        phone: phone || "104",
        services: Array.isArray(services) && services.length ? services : ["General Consultation", "BP & Sugar Screening"],
        notes: notes || "Reviewed by MitraWell Coordinator."
      });
      return clinic.toObject();
    },
    async createPoll({ circleId, question, options }) {
      const poll = await Poll.create({
        pollId: `poll-${Date.now()}`,
        circleId: circleId || "circle-partners",
        question: question.slice(0, 160),
        options: options.slice(0, 4).map((label, i) => ({
          optionId: `opt-${Date.now()}-${i}`,
          label: String(label).slice(0, 80),
          votes: 0
        }))
      });
      return poll.toObject();
    },
    async getAnalytics() {
      const [users, circles, posts, clinics, appointments, questions, polls] = await Promise.all([
        User.find().lean(),
        Circle.countDocuments(),
        Post.find().lean(),
        Clinic.countDocuments(),
        Appointment.countDocuments(),
        Question.find().lean(),
        Poll.find().lean()
      ]);
      const womenUsers = users.filter((u) => u.gender !== "men").length;
      const menUsers = users.filter((u) => u.gender === "men").length;
      const answeredQuestions = questions.filter((q) => q.status === "answered").length;
      const pendingQuestions = questions.filter((q) => q.status === "pending").length;
      const totalVotes = polls.reduce((acc, p) => acc + p.options.reduce((s, o) => s + (o.votes || 0), 0), 0);
      const totalReactions = posts.reduce(
        (acc, p) => acc + (p.reactions?.helpful || 0) + (p.reactions?.strength || 0) + (p.reactions?.meToo || 0),
        0
      );
      const categoryCounts = {};
      questions.forEach((q) => {
        categoryCounts[q.category] = (categoryCounts[q.category] || 0) + 1;
      });
      return {
        totals: {
          users: users.length,
          womenUsers,
          menUsers,
          circles,
          posts: posts.length,
          reactions: totalReactions,
          clinics,
          bookings: appointments,
          answeredQuestions,
          pendingQuestions,
          pollVotes: totalVotes
        },
        qaByCategory: Object.entries(categoryCounts).map(([category, count]) => ({ category, count })),
        weeklyActivity: [
          { day: "Mon", interactions: 42 },
          { day: "Tue", interactions: 58 },
          { day: "Wed", interactions: 67 },
          { day: "Thu", interactions: 74 },
          { day: "Fri", interactions: 89 },
          { day: "Sat", interactions: 105 },
          { day: "Sun", interactions: 94 + posts.length + appointments }
        ]
      };
    },
    async getFriendsState(userId) {
      const mine = await FriendRequest.find({ $or: [{ fromUserId: userId }, { toUserId: userId }] }).lean();
      const friendIds = [];
      const incoming = [];
      const outgoing = [];
      mine.forEach((r) => {
        if (r.status === "accepted") {
          friendIds.push(r.fromUserId === userId ? r.toUserId : r.fromUserId);
        } else if (r.status === "pending") {
          if (r.toUserId === userId) incoming.push(r);
          else outgoing.push(r);
        }
      });
      return { friendIds, incoming, outgoing, relationships: mine };
    },
    async areFriends(userA, userB) {
      const pairKey = makePairKey(userA, userB);
      const [left, right, relationship] = await Promise.all([
        User.findOne({ userId: userA }).select("gender").lean(),
        User.findOne({ userId: userB }).select("gender").lean(),
        FriendRequest.exists({ pairKey, status: "accepted" })
      ]);
      return Boolean(left && right && left.gender === right.gender && relationship);
    },
    async sendFriendRequest({ fromUser, toUserId }) {
      const target = await User.findOne({ userId: toUserId }).lean();
      if (!target) return { error: "Recipient user not found.", status: 404 };
      if (target.userId === fromUser.userId) return { error: "Cannot send a friend request to yourself.", status: 400 };
      if (target.gender !== fromUser.gender) return { error: "Friend requests and private chats are for people on the same track. Use the Community Lounge to meet everyone.", status: 403 };
      const pairKey = makePairKey(fromUser.userId, toUserId);
      const existing = await FriendRequest.findOne({ pairKey });
      if (existing) {
        if (existing.status === "accepted") return { error: "You are already friends.", status: 409 };
        if (existing.status === "pending") {
          if (existing.fromUserId === toUserId) {
            existing.status = "accepted";
            await existing.save();
            return { request: existing.toObject(), autoAccepted: true };
          }
          return { error: "Friend request already sent.", status: 409 };
        }
        existing.fromUserId = fromUser.userId;
        existing.fromName = fromUser.name;
        existing.fromGender = fromUser.gender === "men" ? "men" : "women";
        existing.toUserId = target.userId;
        existing.toName = target.name;
        existing.toGender = target.gender === "men" ? "men" : "women";
        existing.status = "pending";
        await existing.save();
        return { request: existing.toObject() };
      }
      const doc = await FriendRequest.create({
        requestId: `fr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        pairKey,
        fromUserId: fromUser.userId,
        fromName: fromUser.name,
        fromGender: fromUser.gender === "men" ? "men" : "women",
        toUserId: target.userId,
        toName: target.name,
        toGender: target.gender === "men" ? "men" : "women",
        status: "pending"
      });
      return { request: doc.toObject() };
    },
    async respondFriendRequest({ requestId, userId, action }) {
      const doc = await FriendRequest.findOne({ requestId });
      if (!doc) return { error: "Friend request not found.", status: 404 };
      if (action === "accept" || action === "decline") {
        if (doc.toUserId !== userId) return { error: "Only the recipient can respond to this request.", status: 403 };
        if (doc.status !== "pending") return { error: "Request is no longer pending.", status: 400 };
        doc.status = action === "accept" ? "accepted" : "declined";
        await doc.save();
        return { request: doc.toObject() };
      }
      if (action === "cancel") {
        if (doc.fromUserId !== userId) return { error: "Only the sender can cancel this request.", status: 403 };
        const plain = doc.toObject();
        await FriendRequest.deleteOne({ requestId });
        return { removed: true, request: plain };
      }
      if (action === "unfriend") {
        if (doc.fromUserId !== userId && doc.toUserId !== userId) {
          return { error: "Not authorized to remove this connection.", status: 403 };
        }
        const plain = doc.toObject();
        await FriendRequest.deleteOne({ requestId });
        return { removed: true, request: plain };
      }
      return { error: "Unsupported action.", status: 400 };
    },
    async listGroups() {
      return GroupChat.find().sort({ createdAt: -1 }).lean();
    },
    async findGroupById(groupId) {
      return GroupChat.findOne({ groupId }).lean();
    },
    async createGroup({ name, audience = "all", creator, memberIds = [] }) {
      const normAudience = ["women", "men", "all"].includes(audience) ? audience : "all";
      const uniqueMembers = Array.from(new Set([creator.userId, ...memberIds.map(String)]));
      const groupId = `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const cleanName = String(name || "Friend Wellness Group").trim().slice(0, 60);
      const doc = await GroupChat.create({
        groupId,
        name: cleanName,
        audience: normAudience,
        createdBy: creator.userId,
        creatorName: creator.name,
        memberIds: uniqueMembers,
        messages: [
          {
            id: `gmsg-${Date.now()}`,
            groupId,
            userId: creator.userId,
            author: creator.name,
            role: creator.role || "member",
            gender: creator.gender === "men" ? "men" : "women",
            text: `Created group "${cleanName}". Say hello!`,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          }
        ]
      });
      return doc.toObject();
    },
    async joinGroup(groupId, user) {
      const grp = await GroupChat.findOne({ groupId });
      if (!grp) return { error: "Group chat not found.", status: 404 };
      if (grp.audience === "women" && user.gender !== "women") {
        return { error: "This Friend Group is restricted to Women accounts only.", status: 403 };
      }
      if (grp.audience === "men" && user.gender !== "men") {
        return { error: "This Friend Group is restricted to Men accounts only.", status: 403 };
      }
      if (!grp.memberIds.includes(user.userId)) {
        grp.memberIds.push(user.userId);
        await grp.save();
      }
      return { group: grp.toObject() };
    },
    async addGroupMessage(groupId, user, rawText) {
      const grp = await GroupChat.findOne({ groupId });
      if (!grp) return { error: "Group chat not found.", status: 404 };
      if (grp.audience === "women" && user.gender !== "women") {
        return { error: "Women-Only group restriction.", status: 403 };
      }
      if (grp.audience === "men" && user.gender !== "men") {
        return { error: "Men-Only group restriction.", status: 403 };
      }
      if (!grp.memberIds.includes(user.userId)) grp.memberIds.push(user.userId);
      const text = String(rawText || "").trim().slice(0, 600);
      if (!text) return { error: "Message text is required.", status: 400 };
      const msg = {
        id: `gmsg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        groupId,
        userId: user.userId,
        author: user.name,
        role: user.role || "member",
        gender: user.gender === "men" ? "men" : "women",
        text,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };
      grp.messages.push(msg);
      if (grp.messages.length > 80) grp.messages = grp.messages.slice(-80);
      await grp.save();
      return { message: msg, group: grp.toObject() };
    },
    async listMeds(profileKey = "default") {
      const meds = await MedSchedule.find({ profileKey: { $in: [profileKey, "default"] } }).sort({ time24: 1 }).lean();
      return { meds, conflicts: detectMedConflicts(meds) };
    },
    async addMed({ profileKey = "default", name, category = "other", time24 = "08:00", notes = "" }) {
      const doc = await MedSchedule.create({
        medId: `med-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        profileKey,
        name: String(name || "Supplement").trim().slice(0, 80),
        category: ["iron", "calcium", "thyroid", "vitamin_d", "bp", "other"].includes(category) ? category : "other",
        time24: /^\d{2}:\d{2}$/.test(String(time24)) ? time24 : "08:00",
        notes: String(notes || "").trim().slice(0, 200),
        takenToday: false,
        streakCount: 0
      });
      const meds = await MedSchedule.find({ profileKey: { $in: [profileKey, "default"] } }).sort({ time24: 1 }).lean();
      return { med: doc.toObject(), meds, conflicts: detectMedConflicts(meds) };
    },
    async toggleMedDose(medId, profileKey = "default") {
      const item = await MedSchedule.findOne({ medId });
      if (!item) return null;
      item.takenToday = !item.takenToday;
      item.streakCount = Math.max(0, (item.streakCount || 0) + (item.takenToday ? 1 : -1));
      await item.save();
      const score = await getOrCreateScore(profileKey);
      if (item.takenToday) {
        score.sakhiPoints += 5;
        await score.save();
      }
      const meds = await MedSchedule.find({ profileKey: { $in: [profileKey, "default"] } }).sort({ time24: 1 }).lean();
      return { med: item.toObject(), meds, conflicts: detectMedConflicts(meds), scoreState: score.toObject() };
    },
    async deleteMed(medId, profileKey = "default") {
      await MedSchedule.deleteOne({ medId });
      const meds = await MedSchedule.find({ profileKey: { $in: [profileKey, "default"] } }).sort({ time24: 1 }).lean();
      return { deleted: true, meds, conflicts: detectMedConflicts(meds) };
    }
  };
}

async function initDatabase({ mongoUri, dbPath, useJsonFallback } = {}) {
  const targetUri = mongoUri || process.env.MONGODB_URI;
  const fallbackPath = dbPath || path.join(__dirname, "..", "data", "db.json");

  if (!useJsonFallback && targetUri) {
    try {
      await mongoose.connect(targetUri, { serverSelectionTimeoutMS: 10000 });
      await seedMongoIfEmpty();
      return createMongoRepository();
    } catch (err) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(`MongoDB connection failed in production (${err.message}). Check MONGODB_URI, the Atlas database user, and the Atlas IP access list.`);
      }
      console.warn(`MongoDB unavailable (${err.message}); using local JSON fallback store.`);
    }
  }

  return createJsonRepository(fallbackPath);
}

module.exports = { initDatabase };
