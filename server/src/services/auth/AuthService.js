/**
 * Authentication Service
 *
 * Handles user authentication using Supabase Auth
 * Provides JWT token-based authentication
 */

class AuthService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Register a new user
   */
  async register(email, password, metadata = {}) {
    try {
      const { data, error } = await this.db.auth.signUp({
        email,
        password,
        options: {
          data: metadata
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      // Supabase returns user and session
      return {
        user: data.user,
        session: data.session,
        access_token: data.session?.access_token,
        refresh_token: data.session?.refresh_token
      };
    } catch (error) {
      throw new Error(`Registration failed: ${error.message}`);
    }
  }

  /**
   * Login user with email and password
   */
  async login(email, password) {
    try {
      const { data, error } = await this.db.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        throw new Error(error.message);
      }

      // Return user data and JWT tokens
      return {
        user: {
          id: data.user.id,
          email: data.user.email,
          user_metadata: data.user.user_metadata,
          created_at: data.user.created_at
        },
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          expires_at: data.session.expires_at,
          expires_in: data.session.expires_in,
          token_type: data.session.token_type
        }
      };
    } catch (error) {
      throw new Error(`Login failed: ${error.message}`);
    }
  }

  /**
   * Logout user (invalidate session)
   */
  async logout(accessToken) {
    try {
      // Set the session before signing out
      const { error } = await this.db.auth.signOut();

      if (error) {
        throw new Error(error.message);
      }

      return { success: true };
    } catch (error) {
      throw new Error(`Logout failed: ${error.message}`);
    }
  }

  /**
   * Verify JWT token and get user
   */
  async verifyToken(token) {
    try {
      const { data, error } = await this.db.auth.getUser(token);

      if (error) {
        throw new Error(error.message);
      }

      return {
        valid: true,
        user: {
          id: data.user.id,
          email: data.user.email,
          user_metadata: data.user.user_metadata,
          created_at: data.user.created_at
        }
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * Get current user from token
   */
  async getCurrentUser(token) {
    try {
      const { data, error } = await this.db.auth.getUser(token);

      if (error) {
        throw new Error(error.message);
      }

      return data.user;
    } catch (error) {
      throw new Error(`Failed to get current user: ${error.message}`);
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshSession(refreshToken) {
    try {
      const { data, error } = await this.db.auth.refreshSession({
        refresh_token: refreshToken
      });

      if (error) {
        throw new Error(error.message);
      }

      return {
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          expires_at: data.session.expires_at,
          expires_in: data.session.expires_in
        }
      };
    } catch (error) {
      throw new Error(`Token refresh failed: ${error.message}`);
    }
  }

  /**
   * Reset password request
   */
  async requestPasswordReset(email) {
    try {
      const { error } = await this.db.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.FRONTEND_URL}/reset-password`
      });

      if (error) {
        throw new Error(error.message);
      }

      return { success: true, message: 'Password reset email sent' };
    } catch (error) {
      throw new Error(`Password reset request failed: ${error.message}`);
    }
  }

  /**
   * Update password
   */
  async updatePassword(token, newPassword) {
    try {
      // Set the session first
      await this.db.auth.setSession({
        access_token: token,
        refresh_token: ''
      });

      const { error } = await this.db.auth.updateUser({
        password: newPassword
      });

      if (error) {
        throw new Error(error.message);
      }

      return { success: true, message: 'Password updated successfully' };
    } catch (error) {
      throw new Error(`Password update failed: ${error.message}`);
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    try {
      // Query the auth.users table (requires service role)
      const { data, error } = await this.db
        .from('auth.users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        throw new Error(error.message);
      }

      return data;
    } catch (error) {
      throw new Error(`Failed to get user: ${error.message}`);
    }
  }
}

module.exports = AuthService;
