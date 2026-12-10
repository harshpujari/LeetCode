from itertools import accumulate
from typing import List

# Approach 1: itertools.accumulate — O(n) time
class Solution:
    def runningSum(self, nums: List[int]) -> List[int]:
        return list(accumulate(nums))

##################

# Approach 2: in-place prefix sum — O(n) time, O(1) extra space
class Solution:
    def runningSum(self, nums: List[int]) -> List[int]:
        for i in range(1, len(nums)):
            # Update the current element by adding the previous one
            nums[i] += nums[i-1]
        return nums

##################

# Approach 3: sum each prefix from scratch — O(n^2) time
class Solution:
    def runningSum(self, nums: List[int]) -> List[int]:
        return [sum(nums[0:i+1]) for i in range(len(nums))]
