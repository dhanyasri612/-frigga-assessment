import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// Hash password before storing it
export const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

// Compare entered password with stored hash
export const comparePassword = async (enteredPassword, storedHash) => {
  return await bcrypt.compare(enteredPassword, storedHash);
};
