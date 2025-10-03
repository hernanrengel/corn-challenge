"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedisClient = getRedisClient;
const ioredis_1 = __importDefault(require("ioredis"));
let redis = null;
function getRedisClient() {
    if (redis)
        return redis;
    const url = process.env.REDIS_URL || "redis://localhost:6379";
    redis = new ioredis_1.default(url);
    return redis;
}
