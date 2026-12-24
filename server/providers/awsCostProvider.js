import { CostExplorerClient, GetCostAndUsageCommand } from '@aws-sdk/client-cost-explorer';

function getAwsCredentials() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const region = process.env.AWS_REGION?.trim() || 'us-east-1';

  return {
    configured: Boolean(accessKeyId && secretAccessKey),
    region,
    accessKeyId,
    secretAccessKey,
  };
}

function createClient() {
  const { configured, region, accessKeyId, secretAccessKey } = getAwsCredentials();
  if (!configured) {
    throw new Error('AWS credentials are not configured in server environment variables.');
  }

  return new CostExplorerClient({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

function defaultDateRange() {
  const end = new Date();
  const start = new Date();
  start.setUTCDate(end.getUTCDate() - 30);
  // AWS Cost Explorer End date is exclusive, so add 1 day
  const endExclusive = new Date(end);
  endExclusive.setUTCDate(end.getUTCDate() + 1);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: endExclusive.toISOString().slice(0, 10),
  };
}

export const awsCostProvider = {
  name: 'aws',

  isConfigured() {
    return getAwsCredentials().configured;
  },

  async getStatus() {
    const { configured, region } = getAwsCredentials();
    if (!configured) {
      return {
        configured: false,
        connected: false,
        mode: 'demo',
        region,
        message: 'AWS credentials not configured. Running in Demo Mode.',
      };
    }

    try {
      const client = createClient();
      const end = new Date();
      const start = new Date();
      start.setUTCDate(end.getUTCDate() - 2);
      const command = new GetCostAndUsageCommand({
        TimePeriod: {
          Start: start.toISOString().slice(0, 10),
          End: end.toISOString().slice(0, 10),
        },
        Granularity: 'DAILY',
        Metrics: ['UnblendedCost'],
      });
      await client.send(command);

      return {
        configured: true,
        connected: true,
        mode: 'aws',
        region,
        message: 'Connected to AWS Cost Explorer.',
      };
    } catch (err) {
      return {
        configured: true,
        connected: false,
        mode: 'demo',
        region,
        message: `AWS connection failed: ${err.message}`,
      };
    }
  },

  async getCostRecords({ startDate, endDate, service } = {}) {
    const client = createClient();
    const fallbackRange = defaultDateRange();
    const start = startDate || fallbackRange.startDate;

    // AWS Cost Explorer TimePeriod.End is exclusive
    let endExclusive = endDate;
    if (endDate) {
      const d = new Date(`${endDate}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 1);
      endExclusive = d.toISOString().slice(0, 10);
    } else {
      endExclusive = fallbackRange.endDate;
    }

    const params = {
      TimePeriod: {
        Start: start,
        End: endExclusive,
      },
      Granularity: 'DAILY',
      Metrics: ['UnblendedCost'],
      GroupBy: [{ Type: 'DIMENSION', Key: 'SERVICE' }],
    };

    if (service && service !== 'ALL') {
      params.Filter = {
        Dimensions: {
          Key: 'SERVICE',
          Values: [service],
        },
      };
    }

    const command = new GetCostAndUsageCommand(params);
    const response = await client.send(command);

    const records = [];
    for (const dayBucket of response.ResultsByTime || []) {
      const date = dayBucket.TimePeriod?.Start;
      if (!date) continue;
      const month = date.slice(0, 7);

      for (const group of dayBucket.Groups || []) {
        const svcName = group.Keys?.[0] || 'Other';
        const amountStr = group.Metrics?.UnblendedCost?.Amount || '0';
        const currency = group.Metrics?.UnblendedCost?.Unit || 'USD';
        const amount = Number(parseFloat(amountStr).toFixed(2));

        if (amount > 0) {
          records.push({
            date,
            month,
            service: svcName,
            amount,
            currency,
            region: getAwsCredentials().region,
          });
        }
      }
    }

    return {
      source: 'aws',
      records,
    };
  },
};
