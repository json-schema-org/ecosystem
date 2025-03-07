import { Octokit } from 'octokit';
import { getInput } from './setup.js';
import { DataRecorder } from './dataRecorder.js';

const CSV_FILE_NAME = `initialTopicRepoData-${Date.now()}.csv`;

async function fetchRepositoriesWithTopic(octokit, topic, numRepos) {
  console.log(`Fetching repositories with topic: ${topic}`);
  
  const perPage = 100; //allow max 100 items/page
  const maxResults = numRepos === -1 ? 1000 : Math.min(numRepos, 1000); //Cap at 1000
  const pages = Math.ceil(maxResults / perPage);
  
  let allRepos = [];
  
  for (let page = 1; page <= pages; page++) {
    console.log(`Fetching page ${page} of ${pages} for topic: ${topic}`);
    
    const response = await octokit.rest.search.repos({
      q: `topic:${topic}`,
      per_page: perPage,
      page: page,
      sort: 'updated',
      order: 'desc'
    });
    
    const repos = response.data.items;
    allRepos = [...allRepos, ...repos];
    
    // If received fewer items than requested, we've reached the end
    if (repos.length < perPage) break;
    
    // If reached our target number of repos, stop
    if (numRepos !== -1 && allRepos.length >= numRepos) {
      allRepos = allRepos.slice(0, numRepos);
      break;
    }
    
    // Rate limits
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  return allRepos;
}

function extractRepositoryData(repo) {
  console.log(`Extracting data for repository: ${repo.full_name}`);
  
  const creationDate = Date.parse(repo.created_at);
  
  // Topics are directly available in the search response
  const repoTopics = repo.topics || [];
  
  const singleRowData = {
    repository: repo.full_name,
    repoTopics: `"${repoTopics.join(', ')}"`,
    date_first_commit: null, // skipping this as per requirements
    creation: creationDate,
    date_first_release: null, // skipping this as per requirements
  };
  
  return singleRowData;
}

async function main(token, topic, numRepos) {
  const octokit = new Octokit({ auth: token });
  
  // Fetch repositories with the specified topic
  const repositories = await fetchRepositoriesWithTopic(octokit, topic, numRepos);
  console.log(`Found ${repositories.length} repositories with topic: ${topic}`);
  
  // Set up CSV recorder
  const csvColumns = [
    'repo',
    'repo_topics',
    'date_first_commit',
    'creation',
    'date_first_release',
  ];
  const dataRecorder = new DataRecorder(`./data/${CSV_FILE_NAME}`, csvColumns);
  
  // Process each repository
  let processedRepos = 0;
  for (const repo of repositories) {
    try {
      const dataRow = extractRepositoryData(repo);
      dataRecorder.appendToCSV(Object.values(dataRow));
      processedRepos++;
      console.log(`Processed ${processedRepos}/${repositories.length}`);
    } catch (err) {
      console.error(`Error processing repository ${repo.full_name}:`, err);
    }
  }
  
  console.log(`Completed processing ${processedRepos} repositories`);
}

export function runMain() {
  const { token, topic, numRepos } = getInput();
  console.log(
    `Starting process with token: REDACTED, topic: ${topic}, numRepos: ${numRepos}`,
  );

  main(token, topic, numRepos);
}

// testing purposes
export { fetchRepositoriesWithTopic, extractRepositoryData };
