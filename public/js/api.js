/**
 * API client to connect with our local Express proxy server
 */

const API = {
  /**
   * Syncs a study session to Notion using local proxy
   * @param {Object} session
   * @param {string} session.subject
   * @param {number} session.duration (in seconds)
   * @param {string} session.notes
   * @param {string} session.date (ISO date string)
   * @returns {Promise<Object>}
   */
  async syncToNotion(session) {
    const notionToken = localStorage.getItem('bigtimer_notion_token');
    const databaseId = localStorage.getItem('bigtimer_database_id');

    if (!notionToken || !databaseId) {
      throw new Error('Notion credentials not configured. Please open Settings.');
    }

    try {
      const response = await fetch('/api/notion/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          notionToken,
          databaseId,
          subject: session.subject,
          duration: session.duration, // Sent in seconds
          notes: session.notes,
          date: session.date
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to sync with Notion');
      }

      return data;
    } catch (error) {
      console.error('Error syncing to Notion:', error);
      throw error;
    }
  },

  /**
   * Fetches shared databases from Notion using local proxy search
   * @param {string} notionToken 
   * @returns {Promise<Array>}
   */
  async fetchDatabases(notionToken) {
    if (!notionToken) {
      throw new Error('Notion token is required to fetch databases.');
    }

    try {
      const response = await fetch('/api/notion/databases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ notionToken })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to search databases in Notion');
      }

      return data.databases || [];
    } catch (error) {
      console.error('Error fetching databases:', error);
      throw error;
    }
  },

  /**
   * Automatically sets up target database columns in Notion
   * @param {string} notionToken 
   * @param {string} databaseId 
   * @returns {Promise<Object>}
   */
  async setupDatabase(notionToken, databaseId) {
    if (!notionToken || !databaseId) {
      throw new Error('Notion token and database ID are required for setup.');
    }

    try {
      const response = await fetch('/api/notion/setup-database', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ notionToken, databaseId })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to auto-configure database properties');
      }

      return data;
    } catch (error) {
      console.error('Error configuring database schema:', error);
      throw error;
    }
  }
};
