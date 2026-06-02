const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Notion Sync Proxy
app.post('/api/notion/sync', async (req, res) => {
  const { notionToken, databaseId, subject, duration, notes, date } = req.body;

  if (!notionToken || !databaseId || !subject || !duration || !date) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  console.log(`[Sync Request] Subject: ${subject}, Duration: ${(duration / 60).toFixed(2)} mins, Date: ${date}`);

  try {
    const notionBody = {
      parent: { database_id: databaseId },
      properties: {
        'Name': {
          title: [
            {
              text: {
                content: `${subject} Study Session`
              }
            }
          ]
        },
        'Subject': {
          select: {
            name: subject
          }
        },
        'Duration (mins)': {
          number: parseFloat((duration / 60).toFixed(2)) // Convert seconds to minutes
        },
        'Date': {
          date: {
            start: date
          }
        },
        'Notes': {
          rich_text: [
            {
              text: {
                content: notes || ''
              }
            }
          ]
        }
      }
    };

    const response = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${notionToken}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(notionBody)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Notion API error details:', data);
      return res.status(response.status).json({
        error: data.message || 'Error creating Notion page',
        details: data
      });
    }

    console.log(`[Sync Success] Page created successfully with ID: ${data.id}`);
    return res.status(200).json({ success: true, pageId: data.id });
  } catch (error) {
    console.error('Proxy integration error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Notion Search Databases Proxy
app.post('/api/notion/databases', async (req, res) => {
  const { notionToken } = req.body;

  if (!notionToken) {
    return res.status(400).json({ error: 'Missing integration token' });
  }

  try {
    const response = await fetch('https://api.notion.com/v1/search', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${notionToken}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        filter: {
          value: 'database',
          property: 'object'
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Notion API search error:', data);
      return res.status(response.status).json({
        error: data.message || 'Error searching Notion databases',
        details: data
      });
    }

    const databases = data.results.map(db => {
      const title = db.title ? db.title.map(t => t.plain_text).join('') : 'Untitled Database';
      return { id: db.id, title };
    });

    console.log(`[Search Success] Found ${databases.length} databases`);
    return res.status(200).json({ success: true, databases });
  } catch (error) {
    console.error('Proxy search error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Notion Setup Database Schema Proxy
app.post('/api/notion/setup-database', async (req, res) => {
  const { notionToken, databaseId } = req.body;

  if (!notionToken || !databaseId) {
    return res.status(400).json({ error: 'Missing token or database ID' });
  }

  try {
    const notionBody = {
      properties: {
        'Subject': {
          select: {}
        },
        'Duration (mins)': {
          number: {}
        },
        'Date': {
          date: {}
        },
        'Notes': {
          rich_text: {}
        }
      }
    };

    const response = await fetch(`https://api.notion.com/v1/databases/${databaseId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${notionToken}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(notionBody)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Notion API update database error:', data);
      return res.status(response.status).json({
        error: data.message || 'Error updating Notion database schema',
        details: data
      });
    }

    console.log(`[Schema Setup Success] Configured properties for database: ${databaseId}`);
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Proxy update database error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Serve frontend fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

module.exports = app;
