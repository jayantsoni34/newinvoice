import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

app.use('*', cors());

// MongoDB Data API Helper
async function queryMongoDB(env, action, collection, payload = {}) {
  const url = `${env.MONGODB_DATA_API_URL}/action/${action}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': env.MONGODB_API_KEY,
    },
    body: JSON.stringify({
      dataSource: env.MONGODB_CLUSTER_NAME,
      database: env.MONGODB_DATABASE_NAME,
      collection,
      ...payload,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(result));
  }

  return result;
}

/* =========================================
   HEALTH CHECK
========================================= */

app.get('/', (c) => {
  return c.text('🟢 User Attendance API is running');
});

/* =========================================
   GET ALL USERS
========================================= */

app.get('/api/users', async (c) => {
  try {
    const data = await queryMongoDB(c.env, 'find', 'users');

    return c.json(data.documents || []);
  } catch (err) {
    return c.json(
      {
        error: 'Server Error',
        details: err.message,
      },
      500
    );
  }
});

/* =========================================
   CREATE USER
========================================= */

app.post('/api/users', async (c) => {
  try {
    const body = await c.req.json();

    if (!body.name) {
      return c.json(
        {
          error: 'Name is required',
        },
        400
      );
    }

    const document = {
      name: body.name,
      designation: body.designation || '',
      location: body.location || '',
      remarks: body.remarks || '',
      doj: body.doj || '',
      uan: body.uan || '',
      esi: body.esi || '',
      account: body.account || '',
      pan: body.pan || '',
      sales: body.sales || 0,
      collection: body.collection || 0,
      salary: body.salary || {},
      attendance: body.attendance || {},
    };

    const data = await queryMongoDB(
      c.env,
      'insertOne',
      'users',
      {
        document,
      }
    );

    return c.json(
      {
        _id: data.insertedId,
        ...document,
      },
      201
    );
  } catch (err) {
    return c.json(
      {
        error: 'Failed to create user',
        details: err.message,
      },
      400
    );
  }
});

/* =========================================
   UPDATE USER
========================================= */

app.put('/api/users/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();

    const data = await queryMongoDB(
      c.env,
      'findOneAndUpdate',
      'users',
      {
        filter: {
          _id: {
            $oid: id,
          },
        },
        update: {
          $set: body,
        },
        returnDocument: 'after',
      }
    );

    if (!data.document) {
      return c.json(
        {
          error: 'User not found',
        },
        404
      );
    }

    return c.json(data.document);
  } catch (err) {
    return c.json(
      {
        error: 'Failed to update user',
        details: err.message,
      },
      400
    );
  }
});

/* =========================================
   DELETE USER
========================================= */

app.delete('/api/users/:id', async (c) => {
  try {
    const id = c.req.param('id');

    const data = await queryMongoDB(
      c.env,
      'deleteOne',
      'users',
      {
        filter: {
          _id: {
            $oid: id,
          },
        },
      }
    );

    if (data.deletedCount === 0) {
      return c.json(
        {
          error: 'User not found',
        },
        404
      );
    }

    return c.json({
      message: 'User deleted successfully',
    });
  } catch (err) {
    return c.json(
      {
        error: 'Server Error',
        details: err.message,
      },
      500
    );
  }
});

export default app;