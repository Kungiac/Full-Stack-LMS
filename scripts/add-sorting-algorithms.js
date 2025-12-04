const { Client } = require('pg');

async function addSortingAlgorithms() {
  const client = new Client({
    connectionString: process.env.POSTGRES_URL
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Find Computer Science course
    const courseResult = await client.query(
      "SELECT id FROM course WHERE title ILIKE '%computer science%' LIMIT 1"
    );

    if (courseResult.rows.length === 0) {
      console.log('Computer Science course not found');
      return;
    }

    const courseId = courseResult.rows[0].id;
    console.log('Found Computer Science course:', courseId);

    // Find first section
    const sectionResult = await client.query(
      "SELECT id FROM section WHERE course_id = $1 ORDER BY created_at LIMIT 1",
      [courseId]
    );

    if (sectionResult.rows.length === 0) {
      console.log('No section found');
      return;
    }

    const sectionId = sectionResult.rows[0].id;
    console.log('Found section:', sectionId);

    // Find or create the page
    let pageResult = await client.query(
      "SELECT p.id FROM page p JOIN section_pages sp ON sp.page_id = p.id WHERE sp.section_id = $1 LIMIT 1",
      [sectionId]
    );

    let pageId;
    if (pageResult.rows.length === 0) {
      // Create new page
      const newPage = await client.query(
        "INSERT INTO page (title, created_at, updated_at) VALUES ($1, NOW(), NOW()) RETURNING id",
        ['Sorting Algorithms']
      );
      pageId = newPage.rows[0].id;
      
      // Link page to section
      await client.query(
        "INSERT INTO section_pages (section_id, page_id, created_at) VALUES ($1, $2, NOW())",
        [sectionId, pageId]
      );
      console.log('Created new page:', pageId);
    } else {
      pageId = pageResult.rows[0].id;
      // Update page title
      await client.query(
        "UPDATE page SET title = $1, updated_at = NOW() WHERE id = $2",
        ['Sorting Algorithms', pageId]
      );
      console.log('Updated existing page:', pageId);
    }

    // Delete existing blocks for this page
    await client.query(
      "DELETE FROM page_blocks WHERE page_id = $1",
      [pageId]
    );
    console.log('Cleared existing blocks');

    // Create sorting algorithm blocks
    const sortingAlgorithms = [
      {
        title: 'Bubble Sort',
        content: `Bubble Sort is one of the simplest sorting algorithms. It works by repeatedly stepping through the list, comparing adjacent elements and swapping them if they are in the wrong order.

Time Complexity:
- Best Case: O(n) when array is already sorted
- Average Case: O(n²)
- Worst Case: O(n²)

Space Complexity: O(1) - sorts in place

Best Use Case: Small datasets or educational purposes. Not recommended for production use with large datasets due to poor performance.

Key Characteristics:
- Stable sort (maintains relative order of equal elements)
- In-place sorting algorithm
- Simple to understand and implement
- Inefficient for large datasets`
      },
      {
        title: 'Quick Sort',
        content: `Quick Sort is a highly efficient divide-and-conquer sorting algorithm. It works by selecting a 'pivot' element and partitioning the array around it, placing smaller elements before it and larger elements after it.

Time Complexity:
- Best Case: O(n log n)
- Average Case: O(n log n)
- Worst Case: O(n²) with poor pivot selection

Space Complexity: O(log n) for the recursive call stack

Best Use Case: General-purpose sorting for large datasets. Most efficient in practice despite worst-case scenario.

Key Characteristics:
- Not stable (may change relative order of equal elements)
- In-place sorting (with some overhead for recursion)
- Very fast average-case performance
- Widely used in practice (many programming language libraries use variants of Quick Sort)`
      },
      {
        title: 'Merge Sort',
        content: `Merge Sort is a stable, divide-and-conquer algorithm that divides the array into halves, recursively sorts them, and then merges the sorted halves back together.

Time Complexity:
- Best Case: O(n log n)
- Average Case: O(n log n)
- Worst Case: O(n log n)

Space Complexity: O(n) - requires additional space for merging

Best Use Case: When stable sorting is required, or when consistent O(n log n) performance is needed. Excellent for linked lists and external sorting.

Key Characteristics:
- Stable sort (maintains relative order of equal elements)
- Predictable performance - always O(n log n)
- Not in-place (requires extra memory)
- Parallelizable - can be efficiently implemented in parallel
- Used in many standard library implementations`
      },
      {
        title: 'Insertion Sort',
        content: `Insertion Sort builds the sorted array one element at a time by repeatedly taking the next element and inserting it into its correct position among the previously sorted elements.

Time Complexity:
- Best Case: O(n) when array is nearly sorted
- Average Case: O(n²)
- Worst Case: O(n²)

Space Complexity: O(1) - sorts in place

Best Use Case: Small datasets, nearly sorted data, or as part of hybrid algorithms like Timsort. Very efficient for small arrays (< 10-20 elements).

Key Characteristics:
- Stable sort (maintains relative order of equal elements)
- In-place sorting algorithm
- Efficient for small datasets
- Adaptive - performs well on partially sorted data
- Online algorithm - can sort data as it receives it`
      },
      {
        title: 'Heap Sort',
        content: `Heap Sort uses a binary heap data structure to sort elements. It builds a max heap from the data, then repeatedly extracts the maximum element and rebuilds the heap.

Time Complexity:
- Best Case: O(n log n)
- Average Case: O(n log n)
- Worst Case: O(n log n)

Space Complexity: O(1) - sorts in place

Best Use Case: When consistent O(n log n) performance is needed with O(1) space complexity. Good for systems with memory constraints.

Key Characteristics:
- Not stable (may change relative order of equal elements)
- In-place sorting algorithm
- Consistent performance - always O(n log n)
- Not adaptive - doesn't perform better on partially sorted data
- Used in priority queues and selection algorithms`
      }
    ];

    // Insert blocks and link them to the page
    for (let i = 0; i < sortingAlgorithms.length; i++) {
      const algo = sortingAlgorithms[i];
      
      // Create block
      const blockResult = await client.query(
        "INSERT INTO block (title, content, created_at, updated_at) VALUES ($1, $2, NOW(), NOW()) RETURNING id",
        [algo.title, algo.content]
      );
      
      const blockId = blockResult.rows[0].id;
      
      // Link block to page with order
      await client.query(
        'INSERT INTO page_blocks (page_id, block_id, "order", created_at) VALUES ($1, $2, $3, NOW())',
        [pageId, blockId, i]
      );
      
      console.log(`Created block ${i + 1}: ${algo.title}`);
    }

    console.log('\n✓ Successfully added 5 sorting algorithm blocks!');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

addSortingAlgorithms();
