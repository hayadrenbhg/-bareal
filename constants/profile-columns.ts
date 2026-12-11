/** 他ユーザーに返してよい profiles 列。機密列は含めない。 */
export const PUBLIC_PROFILE_COLUMNS =
  'id, username, display_name, avatar_url, bio, gym_name, occupation, instagram_username, weekly_workout_goal, created_at, updated_at' as const;
