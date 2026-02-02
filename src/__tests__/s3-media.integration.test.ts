import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import sharp from "sharp";
import { MongoMemoryServer } from "mongodb-memory-server";
import { mockClient } from "aws-sdk-client-mock";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";

const s3Mock = mockClient(S3Client);

const waitImmediate = () =>
  new Promise<void>((resolve) => setImmediate(() => resolve()));

const makePng = async () => {
  return sharp({
    create: {
      width: 2,
      height: 2,
      channels: 3,
      background: { r: 255, g: 0, b: 0 },
    },
  })
    .png()
    .toBuffer();
};

describe("S3 media flows", () => {
  let mongod: MongoMemoryServer;
  let app: any;
  let User: any;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();

    process.env.NODE_ENV = "test";
    process.env.MONGO_URI = mongod.getUri();
    process.env.JWT_SECRET = "test_jwt_secret";

    // S3 config for utils
    process.env.AWS_REGION = "us-east-1";
    process.env.S3_BUCKET = "test-bucket";
    process.env.AWS_ACCESS_KEY_ID = "test";
    process.env.AWS_SECRET_ACCESS_KEY = "test";
    process.env.S3_PUBLIC_BASE_URL =
      "https://test-bucket.s3.us-east-1.amazonaws.com";

    const { connectMongo } = await import("../db/mongoose");
    await connectMongo();

    const userModel = await import("../modules/user/user.model");
    User = userModel.User;

    const { createApp } = await import("../app");
    app = createApp();
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
    s3Mock.restore();
  });

  beforeEach(async () => {
    s3Mock.reset();
    await User.deleteMany({});
  });

  it("uploads user avatar to S3 and deletes old on replacement", async () => {
    s3Mock.on(PutObjectCommand).resolves({ ETag: '"etag"' });
    s3Mock.on(DeleteObjectsCommand).resolves({});

    const user = await User.create({
      fullName: "Test User",
      email: "user@example.com",
      username: "user",
      password: "hashed",
      role: "user",
      membershipTier: "free",
      status: "active",
      theme: "light",
      language: "en-US",
    });

    const token = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET!);
    const img = await makePng();

    const first = await request(app)
      .patch("/api/users/me/avatar")
      .set("Authorization", `Bearer ${token}`)
      .attach("avatar", img, "avatar.png")
      .expect(200);

    const firstKey = first.body?.data?.avatarKey;
    expect(firstKey).toContain("users/avatars/");

    const second = await request(app)
      .patch("/api/users/me/avatar")
      .set("Authorization", `Bearer ${token}`)
      .attach("avatar", img, "avatar2.png")
      .expect(200);

    const secondKey = second.body?.data?.avatarKey;
    expect(secondKey).toContain("users/avatars/");
    expect(secondKey).not.toBe(firstKey);

    await waitImmediate();

    const deletes = s3Mock.commandCalls(DeleteObjectsCommand);
    expect(deletes.length).toBeGreaterThanOrEqual(1);
    const deleteInput = deletes[deletes.length - 1].args[0].input as any;
    const deletedKeys = deleteInput.Delete.Objects.map((o: any) => o.Key);
    expect(deletedKeys).toContain(firstKey);
  });

  it("creates and deletes event cover image with S3 cleanup", async () => {
    s3Mock.on(PutObjectCommand).resolves({ ETag: '"etag"' });
    s3Mock.on(DeleteObjectsCommand).resolves({});

    const admin = await User.create({
      fullName: "Admin",
      email: "admin@example.com",
      username: "admin",
      password: "hashed",
      role: "admin",
      membershipTier: "vip",
      status: "active",
      theme: "light",
      language: "en-US",
    });

    const token = jwt.sign({ id: admin._id.toString() }, process.env.JWT_SECRET!);
    const img = await makePng();

    const startAt = new Date(Date.now() + 3600_000).toISOString();
    const endAt = new Date(Date.now() + 7200_000).toISOString();

    const created = await request(app)
      .post("/api/events/admin")
      .set("Authorization", `Bearer ${token}`)
      .field("title", "Test Event")
      .field("location", "Somewhere")
      .field("startAt", startAt)
      .field("endAt", endAt)
      .attach("coverImage", img, "cover.png")
      .expect(201);

    const eventId = created.body?.data?._id;
    const coverKey = created.body?.data?.coverImageKey;
    expect(coverKey).toContain("events/covers/");

    await request(app)
      .delete(`/api/events/admin/${eventId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    await waitImmediate();

    const deletes = s3Mock.commandCalls(DeleteObjectsCommand);
    expect(deletes.length).toBeGreaterThanOrEqual(1);
    const deleteInput = deletes[deletes.length - 1].args[0].input as any;
    const deletedKeys = deleteInput.Delete.Objects.map((o: any) => o.Key);
    expect(deletedKeys).toContain(coverKey);
  });

  it("presigns video upload and deletes coaching content video key on delete", async () => {
    s3Mock.on(DeleteObjectsCommand).resolves({});

    const admin = await User.create({
      fullName: "Admin 2",
      email: "admin2@example.com",
      username: "admin2",
      password: "hashed",
      role: "admin",
      membershipTier: "vip",
      status: "active",
      theme: "light",
      language: "en-US",
    });

    const token = jwt.sign({ id: admin._id.toString() }, process.env.JWT_SECRET!);

    const presign = await request(app)
      .post("/api/uploads/presign")
      .set("Authorization", `Bearer ${token}`)
      .send({
        folder: "coaching/videos",
        fileName: "video.mp4",
        contentType: "video/mp4",
      })
      .expect(200);

    const videoKey = presign.body?.data?.key;
    const publicUrl = presign.body?.data?.publicUrl;
    expect(videoKey).toContain("coaching/videos/");
    expect(publicUrl).toContain(videoKey);

    const created = await request(app)
      .post("/api/coaching/admin/content")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Video Content",
        slug: "video-content",
        type: "video",
        accessTier: "free",
        isPublished: false,
        videoUrl: publicUrl,
        videoKey: videoKey,
      })
      .expect(201);

    const contentId = created.body?.data?._id;

    await request(app)
      .delete(`/api/coaching/admin/content/${contentId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    await waitImmediate();

    const deletes = s3Mock.commandCalls(DeleteObjectsCommand);
    expect(deletes.length).toBeGreaterThanOrEqual(1);
    const deleteInput = deletes[deletes.length - 1].args[0].input as any;
    const deletedKeys = deleteInput.Delete.Objects.map((o: any) => o.Key);
    expect(deletedKeys).toContain(videoKey);
  });
});

