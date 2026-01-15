// lib/auth.ts - Authentication utility functions

export interface UserSession {
    id: string;
    name: string;
    email: string;
  }
  
  /**
   * Get the current user from sessionStorage
   * Returns null if no user is logged in
   */
  export function getCurrentUser(): UserSession | null {
    if (typeof window === 'undefined') return null;
    
    const userId = sessionStorage.getItem('user_id');
    const userName = sessionStorage.getItem('user_name');
    const userEmail = sessionStorage.getItem('user_email');
    
    if (!userId || !userName || !userEmail) {
      return null;
    }
    
    return {
      id: userId,
      name: userName,
      email: userEmail,
    };
  }
  
  /**
   * Check if a user is logged in
   */
  export function isAuthenticated(): boolean {
    return getCurrentUser() !== null;
  }
  
  /**
   * Clear user session (logout)
   */
  export function clearSession(): void {
    if (typeof window === 'undefined') return;
    
    sessionStorage.removeItem('user_id');
    sessionStorage.removeItem('user_name');
    sessionStorage.removeItem('user_email');
  }
  
  /**
   * Redirect to login with return URL
   * Call this when you detect an unauthenticated user
   */
  export function redirectToLogin(currentPath?: string): void {
    if (typeof window === 'undefined') return;
    
    const returnUrl = currentPath || window.location.pathname;
    const loginUrl = `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
    window.location.href = loginUrl;
  }